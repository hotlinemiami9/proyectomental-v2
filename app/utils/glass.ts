// A soft height field gives the sides of each stroke a continuous curvature.
// Average along each axis separately so the cost is independent of the bevel radius.
function roundMask(
  input: Float32Array,
  output: Float32Array,
  length: number,
  lines: number,
  radius: number,
  stride: number,
) {
  const step = stride === 1 ? length : 1
  for (let line = 0; line < lines; line++) {
    let total = 0
    const start = line * step
    for (let j = -radius; j < length; j++) {
      if (j + radius < length) total += input[start + (j + radius) * stride]!
      if (j > radius) total -= input[start + (j - radius - 1) * stride]!
      if (j >= 0) output[start + j * stride] = total / (2 * radius + 1)
    }
  }
}

export function renderGlass(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  sky: HTMLImageElement,
  text: string,
) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const box = canvas.getBoundingClientRect()
  const scene = sky.getBoundingClientRect()
  if (!ctx || !scene.width || !box.width || !box.height || !('letterSpacing' in ctx)) return false
  const style = getComputedStyle(host)
  const fontSize = parseFloat(style.fontSize)
  const lineHeight = parseFloat(style.lineHeight)
  const lines = box.height > lineHeight * 1.5 ? text.split(' ') : [text]
  if (Math.abs(lines.length * lineHeight - box.height) > 2) return false
  const scale = 3
  const w = (canvas.width = Math.round(box.width * scale))
  const h = (canvas.height = Math.round(box.height * scale))
  ctx.scale(scale, scale)
  ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
  ctx.letterSpacing = style.letterSpacing
  ctx.textAlign = style.textAlign === 'center' ? 'center' : 'left'
  const metric = ctx.measureText(text)
  const baseline = (lineHeight + metric.fontBoundingBoxAscent - metric.fontBoundingBoxDescent) / 2
  if (!Number.isFinite(baseline)) return false
  lines.forEach((line, n) =>
    ctx.fillText(line, ctx.textAlign === 'center' ? box.width / 2 : 0, baseline + n * lineHeight),
  )
  const result = ctx.getImageData(0, 0, w, h)
  const rgba = result.data
  const depth = new Float32Array(w * h)
  const scratch = new Float32Array(w * h)
  for (let p = 0; p < depth.length; p++) depth[p] = rgba[p * 4 + 3]! / 255
  const radius = Math.max(2, Math.round(fontSize * scale * 0.028))
  for (let i = 0; i < 2; i++) {
    roundMask(depth, scratch, w, h, radius, 1)
    roundMask(scratch, depth, h, w, radius, w)
  }

  // Sample the local photograph through the glass and a wider view for reflections.
  const source = document.createElement('canvas')
  const pad = 64
  source.width = w + 2 * pad
  source.height = h + 2 * pad
  const sample = source.getContext('2d', { willReadFrequently: true })
  if (!sample) return false
  sample.drawImage(
    sky,
    (scene.left - box.left) * scale + pad,
    (scene.top - box.top) * scale + pad,
    scene.width * scale,
    scene.height * scale,
  )
  const pixels = sample.getImageData(0, 0, source.width, source.height).data
  const envW = 480,
    envH = 270
  sample.drawImage(sky, 0, 0, envW, envH)
  const env = sample.getImageData(0, 0, envW, envH).data
  const eta = 1 / 1.5
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x,
        k = 4 * p
      if (!rgba[k + 3]) continue
      const dx = (depth[p - 1]! - depth[p + 1]!) * radius * 2.15
      const dy = (depth[p - w]! - depth[p + w]!) * radius * 2.15
      const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy)
      const nx = dx * nz,
        ny = dy * nz
      // Refraction at an air/glass interface and Schlick's Fresnel approximation.
      const bend = Math.sqrt(1 - eta * eta * (1 - nz * nz)) - eta * nz
      const offset = fontSize * scale * 0.26 * bend
      const i =
        4 * ((y + pad - Math.round(ny * offset)) * source.width + x + pad - Math.round(nx * offset))
      const rx = 2 * nx * nz,
        ry = 2 * ny * nz
      const u = 0.36 + (0.28 * x) / w + 0.34 * rx
      const v = 0.49 + 0.46 * ry
      const j = 4 * (Math.floor(v * envH) * envW + Math.floor(u * envW))
      const fresnel = 0.04 + 0.96 * (1 - nz) ** 5
      const facing = -0.42 * rx - 0.91 * ry
      const key = Math.exp(-(((facing - 0.8) / 0.2) ** 2))
      const fill = Math.exp(-(((facing + 0.63) / 0.17) ** 2))
      const rim = (1 - nz) ** 2
      const reflection = 0.105 + 0.8 * key + 0.54 * fill + 1.04 * rim
      for (let c = 0; c < 3; c++) {
        const transmitted = pixels[i + c]! * (1 - fresnel)
        const reflected = env[j + c]! * (0.19 + fresnel)
        rgba[k + c] = transmitted + reflected + 255 * reflection
      }
    }
  ctx.putImageData(result, 0, 0)
  return true
}
