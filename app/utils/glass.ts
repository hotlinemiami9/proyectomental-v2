import type { Design } from './designs'
import { profiles, type GlassFinish, type Profile } from './glass-geometry'

// Supersample the small curved surfaces, not the whole background.
export const scale = 4
export const padding = 40

export interface GlassInput {
  finish: GlassFinish
  width: number
  height: number
  size: number
  radius: number
  mask?: ImageData
  local: ImageData
  environment: ImageData
}

// Rasterise the actual loaded font on the main thread. The worker needs only
// the coverage mask, never the surrounding page or the contents of the form.
function lettering(
  width: number,
  height: number,
  cut: Profile['cut'],
  style: CSSStyleDeclaration,
  text: string,
) {
  // Measure at a fixed size so font hinting cannot move the baseline on resize.
  const fontSize = parseFloat(style.fontSize)
  const referenceSize = 88
  const ratio = fontSize / referenceSize
  const source = document.createElement('canvas')
  source.width = Math.round(width * scale)
  source.height = Math.round(height * scale)
  const ctx = source.getContext('2d')
  if (!ctx) return
  ctx.scale(scale * ratio, scale * ratio)
  ctx.font = style.fontWeight + ' ' + referenceSize + 'px ' + style.fontFamily
  ctx.letterSpacing = parseFloat(style.letterSpacing) / ratio + 'px'
  ctx.textAlign = style.textAlign === 'center' ? 'center' : 'left'
  const metric = ctx.measureText(text)
  const baseline =
    (height / ratio + metric.fontBoundingBoxAscent - metric.fontBoundingBoxDescent) / 2
  if (!Number.isFinite(baseline)) return
  // Keep a continuous silhouette on the thinnest serifs, even at mobile sizes.
  ctx.lineWidth = ((fontSize < 50 ? 0.46 : 0.28) + (cut === 'lens' ? 1.05 : 0)) / ratio
  ctx.lineJoin = 'round'
  const x = ctx.textAlign === 'center' ? width / (2 * ratio) : 0
  ctx.strokeText(text, x, baseline, width / ratio)
  ctx.fillText(text, x, baseline, width / ratio)
  return ctx.getImageData(0, 0, source.width, source.height)
}

export function prepareGlass(
  host: HTMLElement,
  sky: HTMLImageElement,
  design: Design,
  text?: string,
): GlassInput | undefined {
  const box = host.getBoundingClientRect()
  const scene = sky.getBoundingClientRect()
  const { width, height } = box
  if (!scene.width || !width || !height || !sky.naturalWidth) return
  const style = getComputedStyle(host)
  let finish: GlassFinish
  if (design === 'horizon-combined') finish = text ? 'horizon-galaxy' : 'horizon'
  else finish = design
  const mask = text ? lettering(width, height, profiles[finish].cut, style, text) : undefined
  if (text && !mask) return

  // Keep the crop registered with the photo. The smaller panorama is seen in
  // reflection, including when a mobile button is below the visible sky.
  const source = document.createElement('canvas')
  const cropWidth = Math.ceil(width) + 2 * padding
  const cropHeight = Math.ceil(height) + 2 * padding
  const envWidth = 256
  const envHeight = 144
  source.width = Math.max(cropWidth, envWidth)
  source.height = Math.max(cropHeight, envHeight)
  const ctx = source.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    sky,
    scene.left - box.left + padding,
    scene.top - box.top + padding,
    scene.width,
    scene.height,
  )
  const local = ctx.getImageData(0, 0, cropWidth, cropHeight)
  ctx.drawImage(sky, 0, 0, envWidth, envHeight)
  return {
    finish,
    width,
    height,
    mask,
    local,
    size: text ? parseFloat(style.fontSize) : height,
    radius: Math.min(parseFloat(style.borderTopLeftRadius), height / 2, width / 2),
    environment: ctx.getImageData(0, 0, envWidth, envHeight),
  }
}

export function resolveGlass(pixels: ImageData) {
  const canvas = document.createElement('canvas')
  const buffer = document.createElement('canvas')
  buffer.width = pixels.width
  buffer.height = pixels.height
  const source = buffer.getContext('2d')
  const ctx = canvas.getContext('2d')
  if (!source || !ctx) return
  source.putImageData(pixels, 0, 0)
  // Downsample explicitly so a one-pixel highlight survives browser scaling.
  const ratio = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio)))
  canvas.width = Math.round((pixels.width * ratio) / scale)
  canvas.height = Math.round((pixels.height * ratio) / scale)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(buffer, 0, 0, canvas.width, canvas.height)
  return canvas
}
