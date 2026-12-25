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

// Projected HYG coordinates use a 1600 × 1000 plane. Magnitude and B−V are in tenths.
export function drawOrion(canvas: HTMLCanvasElement, catalog: string): Light[] {
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  const lights: Light[] = []
  const anchors = new Map<string, [number, number]>()
  ctx.scale(canvas.width / 1600, canvas.height / 1000)
  const colors = getComputedStyle(canvas)
  const palette = ['blue', 'white', 'cream', 'amber'].map((key) =>
    colors.getPropertyValue('--star-' + key).trim(),
  )
  for (const row of catalog.trim().split('\n')) {
    const [sx, sy, sm, sc, name] = row.split(',')
    const x = Number(sx),
      y = Number(sy),
      magnitude = Number(sm) / 10,
      color = Number(sc) / 10
    if (name) anchors.set(name, [x, y])
    const tint = palette[color < 0.15 ? 0 : color < 0.65 ? 1 : color < 1.2 ? 2 : 3]!
    const intensity = Math.pow(10, -magnitude * 0.14)
    const radius = 0.37 + intensity * 2.35
    if (magnitude < 5) {
      const extent = radius * (name ? 15 : 7)
      const glow = ctx.createRadialGradient(x, y, 0, x, y, extent)
      glow.addColorStop(0, tint)
      glow.addColorStop(0.12, tint + '70')
      glow.addColorStop(0.4, tint + '21')
      glow.addColorStop(1, tint + '00')
      ctx.globalAlpha = Math.min(1, intensity * 2)
      ctx.fillStyle = glow
      ctx.fillRect(x - extent, y - extent, 2 * extent, 2 * extent)
    }
    ctx.globalAlpha = Math.min(1, 0.17 + intensity * 2.4)
    ctx.fillStyle = tint
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
    if (magnitude < 4.2) lights.push({ x: x / 16, y: y / 10, size: radius * 5 })
  }

  ctx.globalAlpha = 0.38
  ctx.lineWidth = 0.85
  ctx.strokeStyle = palette[1]!
  for (const line of [
    ['Betelgeuse', 'Meissa', 'Bellatrix', 'Mintaka', 'Alnilam', 'Alnitak', 'Betelgeuse'],
    ['Mintaka', 'Rigel', 'Saiph', 'Alnitak'],
    ['Alnilam', 'Hatysa'],
  ]) {
    ctx.beginPath()
    for (const name of line) {
      const point = anchors.get(name)
      if (point) ctx.lineTo(...point)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 0.85
  ctx.font = 'italic 17px Georgia, serif'
  ctx.fillStyle = palette[1]!
  for (const name of ['Rigel', 'Betelgeuse']) {
    const point = anchors.get(name)
    if (!point) continue
    const direction = name === 'Rigel' ? 1 : -1
    ctx.textAlign = direction === 1 ? 'left' : 'right'
    ctx.fillText(name, point[0] + direction * 18, point[1] + 5)
  }
  return lights
}
