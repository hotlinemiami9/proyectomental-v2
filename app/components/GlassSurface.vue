<script setup lang="ts">
import { renderGlass } from '~/utils/glass'

const props = defineProps<{ text: string }>()
const surface = useTemplateRef('surface')
onMounted(() => {
  const canvas = surface.value!
  const host = canvas.parentElement!
  const sky = document.querySelector<HTMLImageElement>('.star-plane img')
  if (!sky) return
  let frame = 0
  const paint = () => {
    if (!canvas.isConnected || !sky.naturalWidth) return
    host.classList.toggle('glass-ready', renderGlass(canvas, host, sky, props.text))
  }
  const refresh = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(paint)
  }
  const observer = new ResizeObserver(refresh)
  window.addEventListener('resize', refresh)
  observer.observe(host)
  observer.observe(sky)
  const variant = new MutationObserver(refresh)
  variant.observe(host.closest('.universe')!, {
    attributes: true,
    attributeFilter: ['data-design'],
  })
  sky.addEventListener('load', refresh)
  document.fonts.addEventListener('loadingdone', refresh)
  watch(() => props.text, refresh)
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', refresh)
    observer.disconnect()
    variant.disconnect()
    sky.removeEventListener('load', refresh)
    document.fonts.removeEventListener('loadingdone', refresh)
  })
})
</script>
<template><canvas ref="surface" class="glass-surface" aria-hidden="true" /></template>
