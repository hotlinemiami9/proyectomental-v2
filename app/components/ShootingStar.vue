<script setup lang="ts">
import { meteorProfiles, meteorStyles, useMeteorStyle } from '~/utils/meteor-styles'
const style = useMeteorStyle()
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
  timer = window.setTimeout(() => launch(test), test ? 700 : random(3, 8) * 60000)
}

function launch(test: boolean) {
  const kind = style.value
  const profile = meteorProfiles[kind]
  const sample = test ? (min: number, max: number) => (min + max) / 2 : random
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
  const dx = Math.min(width * sample(0.23, 0.42), height * 0.45)
  const dy = Math.min(dx * sample(0.24, 0.72), room * sample(0.55, 0.95))
  const length = Math.hypot(dx, dy)
  const left = sample(width * 0.08, width * 0.92 - dx)
  const direction = !test && Math.random() < 0.5 ? 1 : -1
  const top = sample(upper, lower - dy)
  const scale = Math.min(3, Math.max(2, window.devicePixelRatio))
  const duration = sample(460, 840) / profile.speed
  const peak = kind === 'flare' ? 0.93 : sample(0.52, 0.72)
  const power = sample(0.78, 1)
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
    if (kind === 'flare') {
      // Build up along the path, then extinguish within the last few frames.
      const surge = Math.exp(-(((t - peak) / 0.088) ** 2))
      return power * (0.62 * rise ** 0.85 + 0.38 * surge) * (1 - fall) ** 2
    }
    return (
      power * rise ** 1.4 * (1 - fall ** 1.5) * (0.8 + 0.2 * Math.exp(-(((t - peak) / 0.07) ** 2)))
    )
  }
  const start = performance.now()
  function draw(now: number) {
    if (!ctx) return
    const time = Math.max(0, now - start) / duration
    ctx.clearRect(-12, -12, length + 24, 24)
    if (time >= 1 + profile.lifetime) return schedule()
    const head = Math.min(time, 1)
    const tail = Math.max(0, time - profile.lifetime)
    const gradient = ctx.createLinearGradient(length * tail, 0, length * head, 0)
    for (let i = 0; i <= 24; i++) {
      const t = tail + ((head - tail) * i) / 24
      const age = time - t
      const alpha = light(t) * Math.exp(-age * profile.decay) * (1 - age / profile.lifetime)
      gradient.addColorStop(i / 24, 'rgba(' + profile.tint + ',' + Math.max(0, alpha) + ')')
    }
    ctx.fillStyle = gradient
    for (const [thickness, opacity] of [
      [6, 0.045],
      [2.5, 0.17],
      [1, 1],
    ] as const) {
      ctx.globalAlpha = opacity
      const size = thickness * profile.width
      ctx.fillRect(tail * length, -size / 2, (head - tail) * length, size)
    }
    // The short-lived bloom stays at the burn-out point as the head fades.
    if (kind === 'flare' && time > peak - 0.12) {
      const age = time - peak
      const bloom = age < 0 ? Math.exp(-((age / 0.052) ** 2)) : Math.exp(-age * 18)
      ctx.save()
      ctx.translate(length * Math.min(head, peak), 0)
      ctx.scale(1.7, 1)
      ctx.globalAlpha = power * bloom
      const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, 11)
      flash.addColorStop(0, 'white')
      flash.addColorStop(0.13, 'rgba(255,249,228,0.9)')
      flash.addColorStop(0.36, 'rgba(255,227,187,0.24)')
      flash.addColorStop(1, 'rgba(255,216,180,0)')
      ctx.fillStyle = flash
      ctx.fillRect(-11, -11, 22, 22)
      ctx.restore()
    }
    ctx.globalAlpha = light(time)
    const x = head * length
    const radius = profile.radius
    const glow = ctx.createRadialGradient(x, 0, 0, x, 0, radius)
    glow.addColorStop(0, 'white')
    glow.addColorStop(0.13, 'rgba(255,249,230,0.85)')
    glow.addColorStop(0.34, 'rgba(200,225,255,0.2)')
    glow.addColorStop(1, 'transparent')
    ctx.fillStyle = glow
    ctx.fillRect(x - radius, -radius, 2 * radius, 2 * radius)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}

function refresh() {
  schedule()
}
onMounted(() => {
  try {
    const saved = localStorage.getItem('pm.meteorStyle')
    style.value = meteorStyles.find((id) => id === saved) ?? 'classic'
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
watch(style, (value) => {
  try {
    localStorage.setItem('pm.meteorStyle', value)
  } catch {
    /* Optional storage. */
  }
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
