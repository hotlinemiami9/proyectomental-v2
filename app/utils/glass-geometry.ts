import type { Design } from './designs'

// Stroke and thickness are fractions of the lettering size. Shoulder is the
// width of the curved edge of the button in CSS pixels.
export const profiles = {
  horizon: { cut: 'polished', stroke: 0.052, shoulder: 7, thickness: 0.18 },
  'horizon-panel': { cut: 'bevel', stroke: 0.031, shoulder: 3, thickness: 0.12 },
  'horizon-galaxy': { cut: 'lens', stroke: 0.095, shoulder: 10, thickness: 0.32 },
} as const satisfies Record<
  Design,
  { cut: string; stroke: number; shoulder: number; thickness: number }
>
export type Profile = (typeof profiles)[Design]

// Distance to the nearest ink edge, in supersampled pixels. Solve |grad d| = 1
// from the anti-aliased boundary in both directions, including at thin serifs.
export function inkDistance(mask: ImageData, limit: number) {
  const { width, height, data } = mask
  const d = new Float32Array(width * height)
  for (let p = 0; p < d.length; p++) {
    const coverage = data[4 * p + 3]!
    d[p] = coverage === 255 ? limit : coverage / 255 - 0.5
  }
  for (const direction of [1, -1]) {
    for (let row = 1; row < height - 1; row++) {
      const y = direction === 1 ? row : height - 1 - row
      for (let col = 1; col < width - 1; col++) {
        const x = direction === 1 ? col : width - 1 - col
        const p = y * width + x
        if (d[p]! < 0.5) continue
        const a = Math.min(d[p - 1]!, d[p + 1]!)
        const b = Math.min(d[p - width]!, d[p + width]!)
        const delta = a - b
        const next =
          Math.abs(delta) >= 1 ? Math.min(a, b) + 1 : (a + b + Math.sqrt(2 - delta * delta)) / 2
        d[p] = Math.min(d[p]!, next)
      }
    }
  }
  return d
}

// Smooth the normals over less than a screen pixel, leaving the silhouette unchanged.
export function smoothDistance(d: Float32Array, width: number, height: number, radius: number) {
  const temp = new Float32Array(d.length)
  const weight = 1 / (2 * radius + 1)
  for (let y = 0; y < height; y++) {
    let total = 0
    for (let x = -radius; x < width; x++) {
      const p = y * width + x
      if (x + radius < width) total += d[p + radius]!
      if (x > radius) total -= d[p - radius - 1]!
      if (x >= 0) temp[p] = total * weight
    }
  }
  for (let x = 0; x < width; x++) {
    let total = 0
    for (let y = -radius; y < height; y++) {
      const p = y * width + x
      if (y + radius < height) total += temp[p + radius * width]!
      if (y > radius) total -= temp[p - (radius + 1) * width]!
      if (y >= 0) d[p] = total * weight
    }
  }
}

export function surfaceSlope(cut: Profile['cut'], t: number) {
  if (t >= 1) return 0
  const edge = 1 - Math.max(0, t)
  if (cut === 'bevel') {
    // A flat chamfer with a small polished fillet at each end.
    return Math.min(1, edge * 6) * 0.68 + 1.6 * edge ** 12
  }
  if (cut === 'lens') return 1.65 * edge ** 1.25 + 1.3 * edge ** 8
  return 2.45 * edge * edge
}
