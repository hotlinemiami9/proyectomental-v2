<script setup lang="ts">
import type { SkySettings } from '~/utils/sky-settings'
import type { Light } from '~/utils/star-sky'
import { findHighlights } from '~/utils/star-sky'

const sky = useState<SkySettings>('sky')
const lights = shallowRef<Light[]>([])
const image = useTemplateRef('image')

function updateLights() {
  const skyImage = image.value
  if (!skyImage?.complete || !skyImage.naturalWidth || lights.value.length) return
  lights.value = findHighlights(skyImage)
}

const stars = computed(() => {
  const { mode, amount, intensity } = sky.value
  return lights.value.flatMap(({ x, y, size, contrast }, index) => {
    // Distribute the selection over the sky without reassigning phases as the slider moves.
    if ((index * 0.618034) % 1 >= amount / 100) return []
    const horizon = y / 68
    const weight =
      mode === 'atmospheric'
        ? 0.38 + 0.48 * contrast + 0.42 * horizon
        : mode === 'night'
          ? 0.3 + contrast
          : 1
    const period = 3.4 + ((index * 37) % 47) / 10
    return [
      {
        index,
        style: {
          left: x + '%',
          top: y + '%',
          width: size + 'px',
          '--strength': Math.min(1, (weight * intensity) / 100),
          '--period': (mode === 'original' ? period : period * 1.35) + 's',
          '--spark':
            (4.1 + ((index * 71) % 59) / 10) / (mode === 'atmospheric' ? 0.8 + horizon * 0.6 : 1) +
            's',
          '--delay': -((index * 13) % 83) / 10 + 's',
        },
      },
    ]
  })
})

onMounted(updateLights)
</script>

<template>
  <div class="star-sky" aria-hidden="true">
    <div
      class="star-plane"
      :data-mode="sky.mode"
      :data-glow="sky.glow"
      :style="{ '--speed': sky.speed / 100, '--glow': sky.glow / 100 }"
    >
      <img
        ref="image"
        src="/horizonte.webp"
        alt=""
        width="1672"
        height="941"
        @load="updateLights"
      />
      <i v-for="star in stars" :key="star.index" :style="star.style" />
    </div>
    <ShootingStar />
  </div>
</template>
