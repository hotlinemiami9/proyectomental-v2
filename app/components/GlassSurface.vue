<script setup lang="ts">
import type { Design } from '~/utils/designs'
import { prepareGlass, resolveGlass } from '~/utils/glass'

const props = defineProps<{ text?: string }>()
const design = useState<Design>('design')
const surface = useTemplateRef('surface')
onMounted(() => {
  const canvas = surface.value!
  const host = canvas.parentElement!
  const sky = document.querySelector<HTMLImageElement>('.star-plane img')
  if (!sky || typeof Worker === 'undefined') return

  let worker: Worker
  try {
    worker = new Worker(new URL('../workers/glass.ts', import.meta.url), { type: 'module' })
  } catch {
    // Keep the native heading and CSS button when workers are unavailable.
    return
  }
  let frame = 0
  let resizeTimer = 0
  let displayed: HTMLCanvasElement | undefined
  const isTitle = !!props.text
  let fontReady = !isTitle
  let available = true
  const cache = new Map<Design, { key: string; image: HTMLCanvasElement }>()
  let job: { variant: Design; key: string } | undefined
  let pending = false

  function display(image: HTMLCanvasElement) {
    if (displayed === image) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = image.width
    canvas.height = image.height
    ctx.drawImage(image, 0, 0)
    displayed = image
    host.classList.add('glass-ready')
  }

  function paint() {
    if (!available || !canvas.isConnected || !sky || !fontReady) return
    // The title scales as one image. Only the button tracks the crop on resize.
    const variant = design.value
    const box = host.getBoundingClientRect()
    const scene = sky.getBoundingClientRect()
    const key = isTitle
      ? props.text!
      : [
          box.width,
          box.height,
          Math.round(box.x - scene.x),
          Math.round(box.y - scene.y),
          scene.width,
          scene.height,
          window.devicePixelRatio,
        ].join('/')
    const saved = cache.get(variant)
    if (saved?.key === key) {
      display(saved.image)
      return
    }
    const input = prepareGlass(host, sky, variant, props.text)
    if (!input) {
      return
    }
    const buffers = [input.local.data.buffer, input.environment.data.buffer]
    if (input.mask) buffers.push(input.mask.data.buffer)
    job = { variant, key }
    worker.postMessage(input, buffers)
  }
  function refresh() {
    clearTimeout(resizeTimer)
    // Coalesce resize events or quick switches into one redraw of the latest layout.
    if (job) {
      pending = true
      return
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(paint)
  }
  function resize() {
    if (!displayed) return refresh()
    // Let CSS scale the existing image throughout a resize gesture.
    clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(refresh, 140)
  }
  worker.onmessage = ({ data }: MessageEvent<ImageData>) => {
    const completed = job
    job = undefined
    if (pending) {
      pending = false
      refresh()
      return
    }
    if (!completed) return
    const image = resolveGlass(data)
    if (image) {
      cache.set(completed.variant, { key: completed.key, image })
      display(image)
    }
  }

  worker.onerror = () => {
    available = false
    host.classList.remove('glass-ready')
    worker.terminate()
  }

  function reset() {
    cache.clear()
    refresh()
  }
  const observer = new ResizeObserver(resize)
  if (isTitle) {
    // Wait for the actual face before baking the lettering, even on a cold load.
    const style = getComputedStyle(host)
    document.fonts
      .load(style.fontWeight + ' 88px ' + style.fontFamily, props.text)
      .catch(() => undefined)
      .then(() => {
        fontReady = true
        if (canvas.isConnected) refresh()
      })
  } else {
    observer.observe(host)
    observer.observe(sky)
    window.addEventListener('resize', resize)
  }
  sky.addEventListener('load', reset)
  if (!isTitle) document.fonts.addEventListener('loadingdone', reset)
  watch([design, () => props.text], refresh, { flush: 'post' })

  onBeforeUnmount(() => {
    clearTimeout(resizeTimer)
    cancelAnimationFrame(frame)
    worker.terminate()
    observer.disconnect()
    window.removeEventListener('resize', resize)
    sky.removeEventListener('load', reset)
    document.fonts.removeEventListener('loadingdone', reset)
  })
})
</script>
<template><canvas ref="surface" class="glass-surface" aria-hidden="true" /></template>
