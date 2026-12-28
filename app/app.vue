<script setup lang="ts">
import { skyPreset, restoreSky } from '~/utils/sky-settings'
import { designs, restoreDesign, type Design } from '~/utils/designs'

const design = useState<Design>('design', () => designs[0][0])
const sky = useState('sky', () => skyPreset('atmospheric'))

onMounted(() => {
  try {
    design.value = restoreDesign(localStorage.getItem('pm.design'))
    sky.value = restoreSky(localStorage.getItem('pm.sky'))
  } catch {
    /* Storage is optional. */
  }
})
watch(design, (value) => {
  try {
    localStorage.setItem('pm.design', value)
  } catch {
    /* Keep the in-memory selection. */
  }
})
watch(
  sky,
  (value) => {
    try {
      localStorage.setItem('pm.sky', JSON.stringify(value))
    } catch {
      // Storage is optional.
    }
  },
  { deep: true },
)
</script>
<template>
  <UApp>
    <div class="universe dark" :data-design="design">
      <LazyStarSky />
      <NuxtRouteAnnouncer />
      <SiteHeader />
      <NuxtPage />
    </div>
  </UApp>
</template>
