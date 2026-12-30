<script setup lang="ts">
import buttonPreview from '~/assets/glass/button.webp?inline'
import mobileButtonPreview from '~/assets/glass/button-mobile.webp?inline'
import titlePreview from '~/assets/glass/title.webp?inline'
import mobileTitlePreview from '~/assets/glass/title-mobile.webp?inline'
import { prepareGlass, resolveGlass } from '~/utils/glass'

const props = defineProps<{ text?: string }>()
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
    // Keep the initial glass images when workers are unavailable.
    return
  }
  let frame = 0
  let resizeTimer = 0
  let displayed: HTMLCanvasElement | undefined
  const isTitle = !!props.text
  let fontReady = !isTitle
  let available = true
  let displayedKey: string | undefined
  let job: string | undefined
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
    if (displayedKey === key) return
    const input = prepareGlass(host, sky, props.text)
    if (!input) {
      return
    }
    const buffers = [input.local.data.buffer, input.environment.data.buffer]
    if (input.mask) buffers.push(input.mask.data.buffer)
    job = key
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
      displayedKey = completed
      display(image)
    }
  }

  worker.onerror = () => {
    available = false
    host.classList.remove('glass-ready')
    worker.terminate()
  }

  function reset() {
    displayedKey = undefined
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
  watch(() => props.text, refresh, { flush: 'post' })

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
<template>
  <picture class="glass-preview" aria-hidden="true">
    <source media="(max-width: 960px)" :srcset="text ? mobileTitlePreview : mobileButtonPreview" />
    <img :src="text ? titlePreview : buttonPreview" alt="" />
  </picture>
  <canvas ref="surface" class="glass-surface" aria-hidden="true" />
</template>
