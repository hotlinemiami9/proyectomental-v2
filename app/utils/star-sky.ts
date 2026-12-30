import type { SkySettings } from './sky-settings'

const side = 5
const half = 2
const cycleSeconds = 4

export interface Light {
  x: number
  y: number
  contrast: number
  phase: number
  wavePhase: number
}

// Curved fronts travel left to right across the fixed stars in the photograph.
export function wavePhase(x: number, y: number) {
  const bend = 0.26 * Math.sin((2 * Math.PI * y) / 440) + 0.08 * Math.sin((2 * Math.PI * y) / 810)
  const phase = bend - x / 420
  return phase - Math.floor(phase)
}

// Phase offsets stagger the peaks while every star follows the same linear ramp.
export function scintillation(phase: number, seconds: number) {
  const progress = (phase + seconds / cycleSeconds) % 1
  return 1 - Math.abs(2 * progress - 1)
}

// Round only the turns so the middle of each pass retains its linear speed.
export function waveTime(seconds: number) {
  const leg = 8
  const distance = leg - Math.abs((seconds % (2 * leg)) - leg)
  const turn = Math.min(distance, leg - distance)
  const easing = Math.max(0, 0.5 - turn) ** 2
  return distance + (distance < leg / 2 ? easing : -easing)
}

// Rotate the whole wave field together. Sample randomness only when planning a new pass.
export function createDrift(lights: Pick<Light, 'x' | 'y'>[], random = Math.random) {
  let angle = random() * 2 * Math.PI
  function newPass() {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const scale = 0.85 + random() * 0.3
    angle += Math.PI * (0.35 + random() * 1.3)
    return lights.map(({ x, y }) =>
      wavePhase((x * cos + y * sin) * scale, (y * cos - x * sin) * scale),
    )
  }
  let current = newPass()
  let next = newPass()
  let pass = 0
  return (seconds: number) => {
    const index = Math.floor(seconds / 8)
    if (pass !== index) {
      current = next
      next = newPass()
      pass = index
    }
    // Fade between two moving patterns over the last two seconds of each pass.
    const t = Math.max(0, ((seconds % 8) - 6) / 2)
    const mix = t * t * (3 - 2 * t)
    return (i: number) => {
      const level = scintillation(current[i]!, seconds)
      return level + mix * (scintillation(next[i]!, seconds) - level)
    }
  }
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
  const cell = 24
  const occupied = new Uint8Array(width * limit)
  for (let top = 5; top < limit; top += cell) {
    for (let left = 5; left < width - 5; left += cell) {
      let peak = 54
      let light: Pick<Light, 'x' | 'y' | 'contrast'> | undefined
      for (let y = top; y < Math.min(top + cell, limit); y++) {
        for (let x = left; x < Math.min(left + cell, width - 5); x++) {
          const value = at(x, y)
          if (value <= peak || occupied[y * width + x]) continue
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
      // Keep neighbouring cells from animating the same patch twice.
      for (let row = y - side + 1; row < Math.min(limit, y + side); row++) {
        occupied.fill(1, row * width + x - side + 1, row * width + x + side)
      }
      lights.push({
        ...light,
        wavePhase: wavePhase(x, y),
        phase: (x * 0.75487766 + y * 0.56984029) % 1,
      })
    }
  }

  // Both endpoints use the same mask, so only the brightness changes.
  if (!lights.length) return
  const frame = new ImageData(width, limit + half)
  const patches = lights.map(({ x, y }) => {
    const patch = []
    const sky = [0, 1, 2].map((c) => background(x, y, c))
    for (let j = -half; j <= half; j++) {
      for (let i = -half; i <= half; i++) {
        const mask = Math.max(0, 1 - (i * i + j * j) / 5)
        if (!mask) continue
        const offset = 4 * ((y + j) * width + x + i)
        const dim = sky.map((value, c) => expose(pixels[offset + c]!, value, -1))
        const bright = sky.map((value, c) => expose(pixels[offset + c]!, value, 1.65))
        // Concentrate extra exposure on the core.
        const boosted = sky.map((value, c) => expose(pixels[offset + c]!, value, 1.65 * (1 + mask)))
        patch.push({ offset, mask, dim, bright, boosted })
      }
    }
    return patch
  })
  return { lights, patches, frame, width, height: frame.height, drift: createDrift(lights) }
}

export function drawStars(
  ctx: CanvasRenderingContext2D,
  field: NonNullable<ReturnType<typeof prepareStars>>,
  settings: SkySettings,
  seconds: number,
  pattern: 'horizonte' | 'ondas' | 'deriva' = 'horizonte',
) {
  const { intensity, glow, amount, mode } = settings
  const { frame, patches } = field
  const data = frame.data
  const time = pattern === 'ondas' ? waveTime(seconds) : seconds
  const drift = pattern === 'deriva' ? field.drift(seconds) : undefined
  const boost = Math.max(0, glow / 100 - 1)
  field.lights.forEach((star, index) => {
    const patch = patches[index]!
    if ((index * 0.618034) % 1 >= amount / 100) {
      for (const { offset } of patch) data[offset + 3] = 0
      return
    }
    const weight =
      mode === 'atmospheric'
        ? 0.68 + (0.32 * star.y) / field.height
        : mode === 'night'
          ? 0.6 + 0.4 * star.contrast
          : 1
    const level = drift
      ? drift(index)
      : scintillation(pattern === 'ondas' ? star.wavePhase : star.phase, time)
    // Crossfade the two peak exposures above 100%, keeping the dim end unchanged.
    const dimWeight = (1 - level) * weight
    const brightWeight = level * weight * Math.min(1, glow / 100) * (1 - boost)
    const boostedWeight = level * boost
    const opacity = dimWeight + brightWeight + boostedWeight
    const scale = opacity > 0 ? 1 / opacity : 0
    const alpha = 255 * (intensity / 100) * opacity
    for (const { offset, mask, dim, bright, boosted } of patch) {
      for (let c = 0; c < 3; c++) {
        data[offset + c] =
          (dim[c]! * dimWeight + bright[c]! * brightWeight + boosted[c]! * boostedWeight) * scale
      }
      data[offset + 3] = mask * alpha
    }
  })
  ctx.putImageData(frame, 0, 0)
}
