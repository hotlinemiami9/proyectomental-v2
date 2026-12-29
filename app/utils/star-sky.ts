import type { SkySettings } from './sky-settings'

const side = 5
const half = 2
const tau = 2 * Math.PI

export interface Light {
  x: number
  y: number
  contrast: number
  phase: number
  frequency: number
  seed: number
}

// Phase modulation varies the time between peaks without ever stopping the carrier.
export function scintillation(light: Light, seconds: number) {
  const { phase, frequency, seed } = light
  const t = seconds * tau
  const wave =
    phase + t * frequency + 0.54 * Math.sin(t * 0.244 + seed) + 0.31 * Math.sin(t * 0.403 + phase)
  const amplitude = 0.8 + 0.12 * Math.sin(t * 0.289 + seed) + 0.08 * Math.sin(t * 0.137 + phase)
  return amplitude * (0.89 * Math.sin(wave) + 0.11 * Math.sin(2.17 * wave + seed))
}

// Preserve the local sky. Only the signal above the sky level changes exposure.
export function expose(value: number, sky: number, gain: number) {
  return Math.min(255, value + Math.max(0, value - sky) * gain)
}

export function prepareStars(image: HTMLImageElement) {
  const width = image.naturalWidth
  const height = image.naturalHeight
  const sample = document.createElement('canvas')
  sample.width = width
  sample.height = height
  const ctx = sample.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height).data
  const at = (x: number, y: number, c = 1) => pixels[4 * (y * width + x) + c]!
  const background = (x: number, y: number, c = 1) =>
    (at(x - 4, y, c) + at(x + 4, y, c) + at(x, y - 4, c) + at(x, y + 4, c)) / 4
  const lights: Light[] = []
  const limit = Math.floor(height * 0.68)
  const cell = 68
  for (let top = 5; top < limit; top += cell) {
    for (let left = 5; left < width - 5; left += cell) {
      let peak = 90
      let light: Pick<Light, 'x' | 'y' | 'contrast'> | undefined
      for (let y = top; y < Math.min(top + cell, limit); y++) {
        for (let x = left; x < Math.min(left + cell, width - 5); x++) {
          const value = at(x, y)
          if (value <= peak) continue
          const contrast = value - background(x, y)
          if (
            contrast <= peak ||
            value < Math.max(at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1))
          )
            continue
          peak = contrast
          light = { x, y, contrast: contrast / 255 }
        }
      }
      if (!light) continue
      const { x, y } = light
      const seed = (x * 0.75487766 + y * 0.56984029) % 1
      lights.push({
        ...light,
        seed: seed * tau,
        phase: ((x * 0.3157 + y * 0.8353) % 1) * tau,
        frequency: 1.04 + seed * 0.22,
      })
    }
  }

  // Store only the dim and bright endpoints. The original photograph supplies the midpoint.
  const atlas = document.createElement('canvas')
  atlas.width = 2 * side
  atlas.height = lights.length * side
  const brush = atlas.getContext('2d')
  if (!brush || !lights.length) return
  const sheet = brush.createImageData(atlas.width, atlas.height)
  lights.forEach(({ x, y }, row) => {
    const sky = [0, 1, 2].map((c) => background(x, y, c))
    for (let j = -half; j <= half; j++) {
      for (let i = -half; i <= half; i++) {
        const mask = Math.max(0, 1 - (i * i + j * j) / 5)
        if (!mask) continue
        const pos = 4 * ((row * side + j + half) * atlas.width + i + half)
        const bright = pos + 4 * side
        for (let c = 0; c < 3; c++) {
          const pixel = at(x + i, y + j, c)
          sheet.data[pos + c] = expose(pixel, sky[c]!, -1)
          sheet.data[bright + c] = expose(pixel, sky[c]!, 1.65)
        }
        sheet.data[pos + 3] = sheet.data[bright + 3] = 255 * mask
      }
    }
  })
  brush.putImageData(sheet, 0, 0)
  return { lights, atlas, width, height: limit + half }
}

// Lowering peak brightness also shifts the midpoint, so minima never turn into pauses.
export function exposureGain(signal: number, glow: number) {
  const peak = glow / 100
  return (signal + 1) * 0.5 * (0.62 + peak) - 0.62
}

export function drawStars(
  ctx: CanvasRenderingContext2D,
  field: NonNullable<ReturnType<typeof prepareStars>>,
  settings: SkySettings,
  seconds: number,
) {
  const { intensity, glow, amount, mode } = settings
  ctx.clearRect(0, 0, field.width, field.height)
  field.lights.forEach((star, index) => {
    if ((index * 0.618034) % 1 >= amount / 100) return
    const weight =
      mode === 'atmospheric'
        ? 0.68 + (0.32 * star.y) / field.height
        : mode === 'night'
          ? 0.6 + 0.4 * star.contrast
          : 1
    const gain = (exposureGain(scintillation(star, seconds), glow) * weight * intensity) / 100
    ctx.globalAlpha = Math.abs(gain)
    ctx.drawImage(
      field.atlas,
      gain > 0 ? side : 0,
      index * side,
      side,
      side,
      star.x - half,
      star.y - half,
      side,
      side,
    )
  })
  ctx.globalAlpha = 1
}
