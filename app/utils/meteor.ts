export const fadeModes = ['original', 'linear', 'headFirst', 'tailFirst', 'endsFirst'] as const
export type FadeMode = (typeof fadeModes)[number]

export function useMeteorFade() {
  return useState<FadeMode>('meteor-fade', () => 'original')
}

// Times are in milliseconds. The narrow luminous wake fades much faster than the diffuse train.
const profile = { speed: 0.99, wake: 82, train: 285, haze: 0.32, drag: 0.06 }

// Position runs from the beginning of the path (tail) to its end (head).
export function trainBrightness(mode: FadeMode, age: number, position: number, sinceEnd: number) {
  if (mode === 'original') return Math.exp(-age / profile.train)
  const progress = Math.max(0, sinceEnd) / (profile.train * 3)
  const residual = Math.exp(-(age - Math.max(0, sinceEnd)) / 820)
  if (mode === 'linear') return residual * Math.max(0, 1 - progress)
  const order =
    mode === 'headFirst'
      ? 1 - position
      : mode === 'tailFirst'
        ? position
        : 1 - Math.abs(2 * position - 1)
  const fade = Math.min(1, Math.max(0, (progress - 0.64 * order) / 0.36))
  return residual * (1 - fade * fade * (3 - 2 * fade))
}

function bell(distance: number, radius: number) {
  return Math.exp(-0.5 * (distance / radius) ** 2)
}

// Draw in coordinates local to the flight path. Only the small rotated canvas is updated.
export function createMeteor(
  ctx: CanvasRenderingContext2D,
  length: number,
  scale: number,
  flight: number,
  power: number,
  phase: number,
  mode: FadeMode,
) {
  const duration = flight / profile.speed
  const peak = 0.63 + 0.055 * Math.sin(phase)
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
    const intensity = power * envelope * flicker * (0.72 + 0.29 * bell(t - peak, 0.12))
    return {
      x,
      position: u,
      arrival: t * duration,
      intensity,
      drift: Math.sin(11 * u + phase) + 0.4 * Math.sin(22 * u),
    }
  })

  return (elapsed: number) => {
    if (elapsed >= duration + profile.train * (mode === 'original' ? 4 : 3)) return false
    const head = length * path(Math.min(1, elapsed / duration))
    data.fill(0)
    for (let i = 0; i < width; i++) {
      const { x, position, arrival, intensity, drift } = columns[i]!
      const age = Math.max(0, elapsed - arrival)
      const distance = x - head
      if (distance > 9 || (mode === 'original' && age > 4 * profile.train) || intensity < 0.001)
        continue
      const wake = Math.exp(-age / profile.wake) * bell(Math.max(0, distance), 0.62)
      const train =
        profile.haze *
        trainBrightness(mode, age, position, elapsed - duration) *
        bell(Math.max(0, distance), 1.2)
      // Integrate the bright point over a short exposure to soften motion on long paths.
      const core = bell(distance, distance < 0 ? exposure : 1.2) * Math.exp(-age / 25)
      const halo = bell(distance, 3.8) * Math.exp(-age / 46)
      // Freeze the train shape during a controlled wipe so the fading light cannot spread and brighten.
      const spread = (mode === 'original' ? age : Math.min(age, duration - arrival)) / profile.train
      const offset = drift * spread * 0.45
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
        const glow = (0.13 * wake + 0.27 * halo) * bell(y, 1.45)
        const energy = intensity * (line + air + glow)
        if (energy < 0.002) continue
        const pixel = (j * width + i) * 4
        data[pixel] = 204 + 51 * core
        data[pixel + 1] = 230 + 22 * core
        data[pixel + 2] = 255 - 14 * Math.min(1, spread)
        data[pixel + 3] = 255 * (1 - Math.exp(-1.32 * energy))
      }
    }
    ctx.putImageData(frame, 0, 0)
    return true
  }
}
