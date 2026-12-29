// Treat the ink or rounded rectangle as the cross-section of a curved glass lens.
// The normal field and the displaced panorama only change when the layout changes.
export function renderGlass(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  sky: HTMLImageElement,
  text?: string,
) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const box = canvas.getBoundingClientRect()
  const scene = sky.getBoundingClientRect()
  if (!ctx || !scene.width || !box.width || !box.height) return false
  const style = getComputedStyle(host)
  const fontSize = parseFloat(style.fontSize)
  if (text && !('letterSpacing' in ctx)) return false
  const scale = 2
  const w = (canvas.width = Math.round(box.width * scale))
  const h = (canvas.height = Math.round(box.height * scale))
  const rim = text ? Math.max(3, Math.round(fontSize * 0.095)) : 14
  const margin = 48
  const source = document.createElement('canvas')
  source.width = w + 2 * margin
  source.height = h + 2 * margin
  const sample = source.getContext('2d')
  if (!sample) return false
  sample.fillStyle = style.getPropertyValue('--color-night-900')
  sample.fillRect(0, 0, source.width, source.height)
  sample.drawImage(
    sky,
    (scene.left - box.left) * scale + margin,
    (scene.top - box.top) * scale + margin,
    scene.width * scale,
    scene.height * scale,
  )
  const pixels = sample.getImageData(0, 0, source.width, source.height).data
  ctx.scale(scale, scale)
  if (text) {
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    ctx.letterSpacing = style.letterSpacing
    ctx.textAlign = style.textAlign === 'center' ? 'center' : 'left'
    const metric = ctx.measureText(text)
    const lineHeight = parseFloat(style.lineHeight)
    const lines = box.height > lineHeight * 1.5 ? text.split(' ') : [text]
    if (Math.abs(lines.length * lineHeight - box.height) > 2) return false
    const baseline = (lineHeight + metric.fontBoundingBoxAscent - metric.fontBoundingBoxDescent) / 2
    if (!Number.isFinite(baseline)) return false
    lines.forEach((line, n) =>
      ctx.fillText(line, ctx.textAlign === 'center' ? box.width / 2 : 0, baseline + n * lineHeight),
    )
  } else {
    ctx.beginPath()
    ctx.roundRect(0, 0, box.width, box.height, parseFloat(style.borderRadius))
    ctx.fill()
  }
  const result = ctx.getImageData(0, 0, w, h)
  const rgba = result.data
  // Sum opposite samples of the alpha mask to get an outward slope at each edge.
  const linePixels = text ? parseFloat(style.lineHeight) * scale : h
  const coverage = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : rgba[(y * w + x) * 4 + 3]! / 255
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4
      if (!rgba[k + 3]) continue
      let dx = 0,
        dy = 0
      for (let r = 1; r <= rim; r++) {
        const a = coverage(x - r, y - r) - coverage(x + r, y + r)
        const b = coverage(x - r, y + r) - coverage(x + r, y - r)
        dx += coverage(x - r, y) - coverage(x + r, y) + (a + b) * 0.45
        dy += coverage(x, y - r) - coverage(x, y + r) + (a - b) * 0.45
      }
      const nx = dx / (1.9 * rim),
        ny = dy / (1.9 * rim)
      const slope = Math.min(1, Math.hypot(nx, ny))
      const shift = (text ? 24 : 36) * (1 + 0.28 * slope)
      const i =
        4 *
        ((y + margin - Math.round(ny * shift)) * source.width + x + margin - Math.round(nx * shift))
      const facing = -0.42 * nx - 0.91 * ny
      const reflection = Math.pow(Math.max(0, 1 - Math.abs(facing - 0.56) * 2.1), 3)
      const bounce = Math.pow(Math.max(0, 1 - Math.abs(facing + 0.81) * 2.6), 2)
      const edge = Math.pow(slope, 3)
      const band = (y % linePixels) / linePixels + (0.12 * x) / w + ny * 0.2
      const shine = Math.exp(-(((band - 0.41) / 0.07) ** 2))
      const light = 0.82 * reflection + 0.62 * bounce + 0.69 * edge + shine * (text ? 0.31 : 0.11)
      const tint = text ? 0.24 + 0.2 * Math.abs(2 * band - 1) : 0.025
      for (let c = 0; c < 3; c++) {
        const ice = c === 0 ? 162 : c === 1 ? 204 : 246
        rgba[k + c] =
          pixels[i + c]! * (text ? 1.18 : 0.62) + ice * tint + light * (text ? 230 : 168)
      }
    }
  ctx.putImageData(result, 0, 0)
  return true
}
