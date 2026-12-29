<script setup lang="ts">
import { createMeteor, fadeModes, useMeteorFade } from '~/utils/meteor'
const fade = useMeteorFade()
const rate = useState('meteor-preview-rate', () => 100)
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
  el.width = Math.ceil((length + 24) * scale)
  el.height = 24 * scale
  el.style.width = length + 24 + 'px'
  el.style.left = (direction > 0 ? left : left + dx) - 12 + 'px'
  el.style.top = top - 12 + 'px'
  el.style.transform = 'rotate(' + Math.atan2(dy, direction * dx) + 'rad)'
  const render = createMeteor(
    ctx,
    length,
    scale,
    sample(470, 760),
    sample(0.82, 1.1),
    sample(0, Math.PI * 2),
    fade.value,
  )
  // Scale the entire preview clock so motion, diffusion and fading stay in sync.
  let previous = performance.now()
  let elapsed = 0
  function draw(now: number) {
    elapsed += Math.max(0, now - previous) * (test ? rate.value / 100 : 1)
    previous = now
    if (!render(elapsed)) return schedule()
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}

function refresh() {
  schedule()
}
onMounted(() => {
  try {
    const saved = localStorage.getItem('pm.meteorFade')
    fade.value = fadeModes.find((mode) => mode === saved) ?? 'original'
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
watch(fade, (mode) => {
  try {
    localStorage.setItem('pm.meteorFade', mode)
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
