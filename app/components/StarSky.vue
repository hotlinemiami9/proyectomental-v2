<script setup lang="ts">
import type { Light } from '~/utils/star-sky'
import { findHighlights } from '~/utils/star-sky'

const props = defineProps<{ design: 'galaxy' | 'horizon' }>()
const lights = shallowRef<Light[]>([])

function onLoad(event: Event) {
  if (!(event.target instanceof HTMLImageElement)) return
  lights.value = findHighlights(event.target, props.design)
}
</script>

<template>
  <div class="star-sky" aria-hidden="true">
    <div class="star-plane">
      <img
        :src="design === 'horizon' ? '/horizonte.webp' : '/milky-way.webp'"
        alt=""
        width="1672"
        height="941"
        @load="onLoad"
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
