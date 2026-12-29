export const meteorStyles = ['classic', 'persistent', 'flare'] as const
export type MeteorStyle = (typeof meteorStyles)[number]

export function useMeteorStyle() {
  return useState<MeteorStyle>('meteor-style', () => 'classic')
}

// Times are in milliseconds. The narrow luminous wake fades much faster than the diffuse train.
const profiles = {
  classic: { speed: 1.12, wake: 58, train: 98, haze: 0.09, drag: 0.04 },
  persistent: { speed: 0.99, wake: 82, train: 285, haze: 0.32, drag: 0.06 },
  flare: { speed: 1.03, wake: 65, train: 135, haze: 0.14, drag: 0.1 },
}

function bell(distance: number, radius: number) {
  return Math.exp(-0.5 * (distance / radius) ** 2)
}

// Draw in coordinates local to the flight path. Only the small rotated canvas is updated.
export function createMeteor(
  ctx: CanvasRenderingContext2D,
  kind: MeteorStyle,
  length: number,
  scale: number,
  flight: number,
  power: number,
  phase: number,
) {
  const profile = profiles[kind]
  const duration = flight / profile.speed
  const peak = kind === 'flare' ? 0.89 : 0.63 + 0.055 * Math.sin(phase)
  const frame = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
  const { width, height, data } = frame
  const origin = height / 2
  // Project uniform deceleration onto the path, then invert it to timestamp each column.
  const exposure = Math.max(1.65, (length / duration) * 5)
  const path = (t: number) => t * (1 + profile.drag * (1 - t))
  const columns = Array.from({ length: width }, (_, i) => {
    const x = (i + 0.5 - origin) / scale
    const u = Math.min(1, Math.max(0, x / length))
    const b = 1 + profile.drag
    const t = (2 * u) / (b + Math.sqrt(b * b - 4 * profile.drag * u))
    const rise = Math.min(1, t / peak)
    const fall = Math.max(0, (t - peak) / (1 - peak))
    const envelope = Math.sin((rise * Math.PI) / 2) ** 1.55 * Math.cos((fall * Math.PI) / 2) ** 2
    const flicker = 1 + 0.035 * Math.sin(39 * t + phase) + 0.018 * Math.sin(91 * t - phase)
    const flare = kind === 'flare' ? bell(t - peak, t < peak ? 0.048 : 0.021) : 0
    const intensity =
      power *
      envelope *
      flicker *
      (kind === 'flare' ? 0.57 + 1.18 * flare : 0.72 + 0.29 * bell(t - peak, 0.12))
    return {
      x,
      arrival: t * duration,
      intensity,
      flare,
      drift: Math.sin(11 * u + phase) + 0.4 * Math.sin(22 * u),
    }
  })

  return (elapsed: number) => {
    if (elapsed >= duration + profile.train * 4) return false
    const head = length * path(Math.min(1, elapsed / duration))
    data.fill(0)
    for (let i = 0; i < width; i++) {
      const { x, arrival, intensity, flare, drift } = columns[i]!
      const age = Math.max(0, elapsed - arrival)
      const distance = x - head
      if (distance > 9 || age > 4 * profile.train || intensity < 0.001) continue
      const wake = Math.exp(-age / profile.wake) * bell(Math.max(0, distance), 0.62)
      const train = profile.haze * Math.exp(-age / profile.train) * bell(Math.max(0, distance), 1.2)
      // Integrate the bright point over a short exposure to soften motion on long paths.
      const core = bell(distance, distance < 0 ? exposure : 1.2) * Math.exp(-age / 25)
      const halo = bell(distance, 3.8) * Math.exp(-age / 46)
      const spread = age / profile.train
      const offset = drift * spread * (kind === 'persistent' ? 0.45 : 0.1)
      const radius = 0.35 + 0.16 * intensity + 0.18 * core
      const extent = Math.ceil(scale * (5 + 2 * halo + 1.5 * spread))
      for (
        let j = Math.max(0, Math.floor(origin - extent));
        j < Math.min(height, origin + extent);
        j++
      ) {
        const y = (j + 0.5 - origin) / scale
        const line = (wake + 0.85 * core) * bell(y, radius)
        const air = train * bell(y - offset, 0.76 + spread * 0.52)
        const glow = (0.13 * wake + 0.27 * halo) * bell(y, 1.45 + 0.65 * flare)
        const energy = intensity * (line + air + glow)
        if (energy < 0.002) continue
        const pixel = (j * width + i) * 4
        const heat = Math.min(1, core + flare)
        data[pixel] = 204 + 51 * heat + 23 * flare
        data[pixel + 1] = 230 + 22 * heat
        data[pixel + 2] = 255 - 32 * flare - 14 * Math.min(1, spread)
        data[pixel + 3] = 255 * (1 - Math.exp(-1.32 * energy))
      }
    }
    ctx.putImageData(frame, 0, 0)
    return true
  }
}
