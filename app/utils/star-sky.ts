export interface Light {
  x: number
  y: number
  size: number
}

// Find one isolated, bright star per cell. Reject broad highlights in the galactic core.
export function findHighlights(image: HTMLImageElement, scene: 'galaxy' | 'horizon'): Light[] {
  const width = image.naturalWidth
  const height = image.naturalHeight
  const sample = document.createElement('canvas')
  sample.width = width
  sample.height = height
  const ctx = sample.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height).data
  const brightness = (x: number, y: number) => pixels[4 * (y * width + x) + 1] ?? 0
  const lights: Light[] = []
  // In the terrestrial view the lower portion contains mountains and trees.
  const terrestrial = scene === 'horizon'
  const limit = terrestrial ? Math.floor(height * 0.68) : height - 5
  const cell = terrestrial ? 80 : 106
  for (let top = 5; top < limit; top += cell) {
    for (let left = 5; left < width - 5; left += cell) {
      let peak = terrestrial ? 100 : 158
      let light
      for (let y = top; y < Math.min(top + cell, limit); y++) {
        for (let x = left; x < Math.min(left + cell, width - 5); x++) {
          const value = brightness(x, y)
          if (value <= peak) continue
          const sky =
            (brightness(x - 4, y) +
              brightness(x + 4, y) +
              brightness(x, y - 4) +
              brightness(x, y + 4)) /
            4
          if (value - sky <= peak) continue
          peak = value - sky
          light = {
            x: (100 * (x + 0.5)) / width,
            y: (100 * (y + 0.5)) / height,
            size: terrestrial ? 3 + peak / 64 : peak / 28,
          }
        }
      }
      if (light) lights.push(light)
    }
  }
  return lights
}
