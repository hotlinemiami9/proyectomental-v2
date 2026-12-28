<script setup lang="ts">
const enabled = useState<boolean>('meteors', () => true)
const preview = useState('meteor-preview', () => 0)
const canvas = useTemplateRef('trail')
const random = (min: number, max: number) => min + Math.random() * (max - min)
let timer: number
let frame: number
let visible = false
let motion: MediaQueryList
let observer: IntersectionObserver

function cancel() {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  if (canvas.value) canvas.value.width = 0
}

function schedule(test = false) {
  cancel()
  if (!visible || document.hidden || !motion.matches || (!enabled.value && !test)) return
  timer = window.setTimeout(launch, test ? 700 : random(3, 8) * 60000)
}

function launch() {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !el.parentElement) return
  const { clientWidth: width, clientHeight: height } = el.parentElement
  // Use the exposed strip of sky between the navigation and the landing content.
  const header = document.querySelector('.design-controls')?.getBoundingClientRect()
  const upper = (header?.height ? header.bottom + window.scrollY : 58) + 6
  const heading = document.querySelector('.intro')?.getBoundingClientRect()
  const lower = Math.max(
    upper + 20,
    Math.min(height * 0.43, heading ? heading.top + window.scrollY - 5 : height * 0.43),
  )
  const room = lower - upper
  const dx = Math.min(width * random(0.23, 0.42), height * 0.45)
  const dy = Math.min(dx * random(0.24, 0.72), room * random(0.55, 0.95))
  const length = Math.hypot(dx, dy)
  const left = random(width * 0.08, width * 0.92 - dx)
  const direction = Math.random() < 0.5 ? 1 : -1
  const top = random(upper, lower - dy)
  const scale = Math.min(3, Math.max(2, window.devicePixelRatio))
  const duration = random(460, 840)
  const peak = random(0.52, 0.72)
  const power = random(0.78, 1)
  el.width = Math.ceil((length + 24) * scale)
  el.height = 24 * scale
  el.style.width = length + 24 + 'px'
  el.style.left = (direction > 0 ? left : left + dx) - 12 + 'px'
  el.style.top = top - 12 + 'px'
  el.style.transform = 'rotate(' + Math.atan2(dy, direction * dx) + 'rad)'
  ctx.scale(scale, scale)
  ctx.translate(12, 12)
  ctx.globalCompositeOperation = 'lighter'

  // The head flares once. Each point in the trail retains its own brightness as it cools.
  function light(t: number) {
    if (t <= 0 || t >= 1) return 0
    const rise = Math.min(1, t / peak)
    const fall = Math.max(0, (t - peak) / (1 - peak))
    return (
      power * rise ** 1.4 * (1 - fall ** 1.5) * (0.8 + 0.2 * Math.exp(-(((t - peak) / 0.07) ** 2)))
    )
  }
  const start = performance.now()
  function draw(now: number) {
    if (!ctx) return
    const time = Math.max(0, now - start) / duration
    ctx.clearRect(-12, -12, length + 24, 24)
    if (time >= 1.55) return schedule()
    const head = Math.min(time, 1)
    const tail = Math.max(0, time - 0.55)
    const gradient = ctx.createLinearGradient(length * tail, 0, length * head, 0)
    for (let i = 0; i <= 24; i++) {
      const t = tail + ((head - tail) * i) / 24
      const age = time - t
      const alpha = light(t) * Math.exp(-age * 6) * (1 - age / 0.55)
      gradient.addColorStop(i / 24, 'rgba(217,235,255,' + Math.max(0, alpha) + ')')
    }
    ctx.fillStyle = gradient
    for (const [thickness, opacity] of [
      [6, 0.045],
      [2.5, 0.17],
      [1, 1],
    ] as const) {
      ctx.globalAlpha = opacity
      ctx.fillRect(tail * length, -thickness / 2, (head - tail) * length, thickness)
    }
    ctx.globalAlpha = light(time)
    const x = head * length
    const glow = ctx.createRadialGradient(x, 0, 0, x, 0, 9)
    glow.addColorStop(0, 'white')
    glow.addColorStop(0.13, 'rgba(255,249,230,0.85)')
    glow.addColorStop(0.34, 'rgba(200,225,255,0.2)')
    glow.addColorStop(1, 'transparent')
    ctx.fillStyle = glow
    ctx.fillRect(x - 9, -9, 18, 18)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}

function refresh() {
  schedule()
}
onMounted(() => {
  try {
    enabled.value = localStorage.getItem('pm.meteors') !== 'off'
  } catch {
    /* Optional storage. */
  }
  motion = matchMedia('(prefers-reduced-motion: no-preference)')
  motion.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    schedule()
  })
  observer.observe(canvas.value!.parentElement!)
})
watch(enabled, () => {
  try {
    localStorage.setItem('pm.meteors', enabled.value ? 'on' : 'off')
  } catch {
    /* Optional storage. */
  }
  schedule()
})
watch(preview, () => schedule(true))
onUnmounted(() => {
  cancel()
  observer.disconnect()
  motion.removeEventListener('change', refresh)
  document.removeEventListener('visibilitychange', refresh)
})
</script>
<template>
  <canvas ref="trail" class="meteor" width="0" height="0" />
</template>
