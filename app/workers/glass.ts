import { scale, padding, type GlassInput } from '../utils/glass'
import {
  profiles,
  inkDistance,
  smoothDistance,
  surfaceSlope,
  type Profile,
} from '../utils/glass-geometry'

const eta = 1 / 1.5

// Low-pass each photo before refraction. This keeps individual stars from
// stretching into long streaks where the optical surface changes rapidly.
function soften({ data, width }: ImageData) {
  for (const step of [4, width * 4]) {
    const src = data.slice()
    for (let p = step; p < data.length - step; p++) {
      data[p] = (src[p - step]! + 2 * src[p]! + src[p + step]!) * 0.25
    }
  }
}

function sample(data: Uint8ClampedArray, width: number, x: number, y: number, c: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const dx = x - i,
    dy = y - j

  const a = (j * width + i) * 4 + c,
    b = a + 4 * width
  return (
    (data[a]! * (1 - dx) + data[a + 4]! * dx) * (1 - dy) +
    (data[b]! * (1 - dx) + data[b + 4]! * dx) * dy
  )
}
function bell(x: number, width: number) {
  return Math.exp(-((x / width) ** 2))
}

function lighting(
  cut: Profile['cut'],
  text: boolean,
  size: number,
  u: number,
  v: number,
  d: number,
  slope: number,
  nx: number,
  ny: number,
  nz: number,
) {
  // Two broad white sources. Vary their incidence across the object instead
  // of tracing the edge with a line of uniform brightness.
  const tilt = (u - 0.5) * 0.24
  const top = -ny * 0.92 - nx * 0.39
  const side = nx * 0.92 - ny * 0.39
  const grazing = bell(d, text ? 0.55 : 0.58)
  let light: number
  if (text) {
    const onFace = bell(1 - nz, 0.09)
    if (cut === 'bevel') {
      const cutLight =
        0.08 + 0.9 * Math.max(0, top) + 0.7 * Math.max(0, -top) + 0.63 * Math.max(0, -side)
      const plane =
        0.12 + 0.43 * bell(u + 0.34 * v - 0.54, 0.073) + 0.28 * bell(u + 0.27 * v - 1.07, 0.15)
      light = (1 - onFace) * cutLight + onFace * plane + 0.35 * grazing
    } else if (cut === 'lens') {
      const key = bell(top - 0.6 + tilt, 0.25)
      const fill = bell(top + 0.68, 0.21)
      const soft = bell(side + 0.61, 0.26) + 0.53 * bell(side - 0.48, 0.16)
      light =
        0.045 +
        0.53 * key +
        0.42 * fill +
        0.21 * soft +
        0.32 * grazing +
        0.25 * bell(v + u * 0.23 - 0.4, 0.11)
    } else {
      const key = bell(top - 0.58 + tilt, 0.24)
      const fill = bell(top + 0.69, 0.21)
      const soft = bell(side + 0.61, 0.22) + 0.55 * bell(side - 0.52, 0.13)
      light = 0.087 + 0.68 * key + 0.54 * fill + 0.26 * soft + 0.38 * grazing + 0.1 * (1 - nz)
    }
  } else {
    const angle = Math.max(0, -0.55 * nx - 0.84 * ny)
    const glint = bell(u - 0.12, 0.21) * (1 - v) + bell(u - 0.9, 0.2) * v
    const shine = bell(u + 0.22 * v - 0.34, 0.17)
    if (cut === 'bevel') {
      light =
        0.065 +
        (0.1 + 0.38 * angle + 0.23 * glint) * Math.min(1, slope * 1.6) +
        0.33 * grazing +
        0.1 * shine
    } else if (cut === 'lens') {
      const rim = 0.37 * bell(top - 0.82, 0.13) * (1 - u) + 0.35 * bell(top + 0.85, 0.15) * u
      light =
        0.062 +
        0.29 * grazing +
        0.44 * glint * grazing +
        rim +
        0.22 * bell(v + 0.11 * u - 0.11, 0.15) +
        0.15 * bell(side - 0.8, 0.17) +
        0.18 * bell(v + 0.065 * u - 0.98, 0.075)
    } else {
      const key = bell(top - 0.78 + tilt, 0.25) * (0.085 + 0.25 * glint)
      const fill = bell(top + 0.8, 0.22) * (0.05 + 0.22 * glint)
      light =
        0.052 +
        (0.41 + 0.48 * glint) * grazing +
        key +
        fill +
        0.14 * shine * (1 - v) +
        0.11 * angle +
        0.16 * bell(v - 0.94, 0.14) * u
    }
  }
  if (text && size < 58) light += (0.1 * (58 - size)) / 22

  return light
}

// Expose the short, receding glass wall only on the cut version. Work upwards
// so a sample can never pick up the extrusion of a previously shaded pixel.
function extrude({ width: w, height: h, data: rgba }: ImageData, size: number) {
  const steps = Math.max(2, Math.round(size * 0.014 * scale))
  for (let y = h - 1; y >= steps; y--)
    for (let x = steps; x < w; x++) {
      const p = (y * w + x) * 4
      const a = rgba[p + 3]! / 255
      if (a === 1) continue
      for (let j = 1; j <= steps; j++) {
        const q = p - 4 * (w * j + Math.round(0.5 * j))
        const b = rgba[q + 3]! / 255
        if (b < 0.6) continue
        const light = 0.26 + (0.51 * j) / steps
        const alpha = 0.76 * (1 - a)
        for (let c = 0; c < 3; c++)
          rgba[p + c] = (rgba[p + c]! * a + alpha * (rgba[q + c]! * light + 16)) / (a + alpha)
        rgba[p + 3] = (a + alpha) * 255
        break
      }
    }
}

function render({
  width: cw,
  height: ch,
  mask,
  design,
  size,
  radius,
  local,
  environment: env,
}: GlassInput) {
  const profile = profiles[design]
  const { cut } = profile
  const bevel = mask ? profile.stroke * size : profile.shoulder
  const result = mask ?? new ImageData(Math.round(cw * scale), Math.round(ch * scale))
  const { width: w, height: h, data: rgba } = result
  const depth = mask ? inkDistance(mask, bevel * scale + 4) : null
  if (depth) {
    smoothDistance(depth, w, h, 2)
    smoothDistance(depth, w, h, cut === 'lens' ? 3 : 2)
  }
  soften(local)
  soften(env)
  const { width: lw, data: sceneData } = local,
    { width: ew, height: eh, data: skyData } = env
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x,
        k = 4 * p
      const u = (x + 0.5) / w,
        v = (y + 0.5) / h
      let dx = 0,
        dy = 0,
        d: number
      if (depth) {
        if (!rgba[k + 3] || x === 0 || y === 0 || x === w - 1 || y === h - 1) continue
        d = depth[p]! / scale
        dx = (depth[p - 1]! - depth[p + 1]!) * 0.5
        dy = (depth[p - w]! - depth[p + w]!) * 0.5
      } else {
        // Exact distance and outward normal of a rounded rectangle. The arc meets
        // the straight edge tangentially, even for the capsule.
        const px = (u - 0.5) * cw,
          py = (v - 0.5) * ch
        const ax = Math.max(0, Math.abs(px) - cw / 2 + radius)
        const ay = Math.max(0, Math.abs(py) - ch / 2 + radius)
        const r = Math.sqrt(ax * ax + ay * ay)
        d = radius - r
        if (d < 0) continue
        rgba[k + 3] = 255
        if (r > 0) {
          dx = (Math.sign(px) * ax) / r
          dy = (Math.sign(py) * ay) / r
        }
      }
      const t = Math.max(0, d / bevel)
      const slope = surfaceSlope(cut, t)
      dx *= slope
      dy *= slope
      if (!mask) {
        const curvature = cut === 'lens' ? 0.28 : cut === 'polished' ? 0.09 : 0.015
        dx += curvature * (u - 0.5) * 0.4
        dy += curvature * (v - 0.5) * 2
      }
      const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy)
      const nx = dx * nz,
        ny = dy * nz
      // Refraction through a clear dielectric, with a second view of the panorama
      // reflected on its curved face. No tint in the highlights.
      const bend = Math.sqrt(1 - eta * eta * (1 - nz * nz)) - eta * nz
      const shift = (mask ? size * 0.72 : ch * 1.6) * profile.thickness * bend
      const sx = padding + u * cw - 0.5 - nx * shift,
        sy = padding + v * ch - 0.5 - ny * shift
      const rx = 2 * nx * nz,
        ry = 2 * ny * nz
      const ex = ew * (0.41 + 0.2 * u + 0.27 * rx)
      const ey = eh * (0.49 + 0.39 * ry)
      const fresnel = 0.04 + 0.96 * (1 - nz) ** 5

      const light = lighting(cut, !!mask, size, u, v, d, slope, nx, ny, nz)
      const transmission = (1 - fresnel) * (mask ? 1 : 0.56)
      const reflection = (mask ? 0.16 : 0.17) + fresnel
      for (let c = 0; c < 3; c++) {
        rgba[k + c] =
          sample(sceneData, lw, sx, sy, c) * transmission +
          sample(skyData, ew, ex, ey, c) * reflection +
          light * 255
      }
      // Roll off bright mountain light behind the label, keeping the clear rim.
      if (!mask) {
        const center = Math.min(1, Math.max(0, (d - 4) / 5))
        const luminance = rgba[k]! * 0.2126 + rgba[k + 1]! * 0.7152 + rgba[k + 2]! * 0.0722
        if (luminance > 78 && center > 0) {
          const gain = 1 - center * (1 - (78 + 22 * Math.tanh((luminance - 78) / 22)) / luminance)
          for (let c = 0; c < 3; c++) rgba[k + c] = rgba[k + c]! * gain
        }
      }
    }

  if (cut === 'bevel' && mask) extrude(result, size)
  return result
}

self.onmessage = ({ data }: MessageEvent<GlassInput>) => {
  const result = render(data)
  self.postMessage(result, { transfer: [result.data.buffer] })
}
