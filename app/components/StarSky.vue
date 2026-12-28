<script setup lang="ts">
import type { Light } from '~/utils/star-sky'
import { findHighlights } from '~/utils/star-sky'

const lights = shallowRef<Light[]>([])
const image = useTemplateRef('image')

function updateLights() {
  const sky = image.value
  if (!sky?.complete || !sky.naturalWidth || lights.value.length) return
  lights.value = findHighlights(sky)
}

onMounted(updateLights)
</script>

<template>
  <div class="star-sky" aria-hidden="true">
    <div class="star-plane">
      <img
        ref="image"
        src="/horizonte.webp"
        alt=""
        width="1672"
        height="941"
        @load="updateLights"
      />
      <i
        v-for="({ x, y, size }, index) in lights"
        :key="index"
        :style="{
          left: x + '%',
          top: y + '%',
          width: size + 'px',
          animationDuration: 3.4 + ((index * 37) % 47) / 10 + 's',
          animationDelay: -((index * 13) % 83) / 10 + 's',
        }"
      />
    </div>
  </div>
</template>
