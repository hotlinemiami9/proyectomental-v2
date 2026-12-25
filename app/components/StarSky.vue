<script setup lang="ts">
import type { Light } from '~/utils/star-sky'
import { findHighlights, drawOrion } from '~/utils/star-sky'

const props = defineProps<{ design: 'orion' | 'galaxy' | 'horizon' }>()
const atlas = useTemplateRef('atlas')
const lights = shallowRef<Light[]>([])

onMounted(async () => {
  if (props.design !== 'orion') return
  const { default: catalog } = await import('~/assets/sky/orion.csv?raw')
  if (atlas.value) lights.value = drawOrion(atlas.value, catalog)
})

function onLoad(event: Event) {
  if (props.design === 'orion' || !(event.target instanceof HTMLImageElement)) return
  lights.value = findHighlights(event.target, props.design)
}
</script>

<template>
  <div class="star-sky" aria-hidden="true">
    <div class="star-plane">
      <canvas v-if="design === 'orion'" ref="atlas" width="2400" height="1500" />
      <img
        v-else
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
