<script setup lang="ts">
import type { SkySettings } from '~/utils/sky-settings'
import { prepareStars, drawStars } from '~/utils/star-sky'

const route = useRoute()
const pattern = computed(() => {
  const variant = route.params.skyVariant
  return variant === 'ondas' || variant === 'deriva' ? variant : 'horizonte'
})
const sky = useState<SkySettings>('sky')
const image = useTemplateRef('image')
const layer = useTemplateRef('layer')
const photoReady = ref(false)
const visible = ref(false)
const reduced = ref(true)
const active = ref(false)
const field = shallowRef<ReturnType<typeof prepareStars>>()
function updateLights() {
  const el = image.value
  if (!el?.naturalWidth || field.value || reduced.value) return
  field.value = prepareStars(el)
}
async function revealPhoto() {
  const photo = image.value
  if (!photo?.naturalWidth) return
  try {
    await photo.decode()
  } catch {
    return
  }
  if (image.value !== photo) return
  photoReady.value = true
  updateLights()
}
let seconds = 0
onMounted(() => {
  if (image.value?.complete) void revealPhoto()
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const sync = () => {
    reduced.value = media.matches
    active.value = !document.hidden
  }
  sync()
  media.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  const observer = new IntersectionObserver((entries) => {
    visible.value = !!entries[0]?.isIntersecting
  })
  observer.observe(image.value!)
  onBeforeUnmount(() => {
    observer.disconnect()
    media.removeEventListener('change', sync)
    document.removeEventListener('visibilitychange', sync)
  })
  watch(reduced, updateLights, { immediate: true })
  watchEffect((onCleanup) => {
    const stars = field.value
    const canvas = layer.value
    const ctx = canvas?.getContext('2d')
    if (
      !stars ||
      !ctx ||
      !canvas ||
      !visible.value ||
      reduced.value ||
      !active.value ||
      !sky.value.intensity ||
      !sky.value.amount
    )
      return
    let last = performance.now()
    let frame: number
    const paint = (now: number) => {
      frame = requestAnimationFrame(paint)
      const delta = now - last
      if (delta < 1000 / 40 - 1) return
      last = now
      seconds += (delta * sky.value.speed) / 100000
      drawStars(ctx, stars, sky.value, seconds, pattern.value)
    }
    frame = requestAnimationFrame(paint)
    onCleanup(() => {
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    })
  })
})
</script>
<template>
  <div class="star-sky" aria-hidden="true">
    <div class="star-plane" :data-mode="sky.mode" :data-glow="sky.glow">
      <div class="star-detail" :class="{ 'star-detail-ready': photoReady }">
        <img
          ref="image"
          src="/horizonte.webp"
          alt=""
          width="1672"
          height="941"
          fetchpriority="high"
          decoding="async"
          @load="revealPhoto"
        />
        <canvas
          v-if="field"
          ref="layer"
          class="starlight"
          :width="field.width"
          :height="field.height"
        />
      </div>
    </div>
    <ShootingStar />
  </div>
</template>
