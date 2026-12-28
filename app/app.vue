<script setup lang="ts">
import { designs, restoreDesign, type Design } from '~/utils/designs'

const design = useState<Design>('design', () => designs[0][0])

onMounted(() => {
  try {
    design.value = restoreDesign(localStorage.getItem('pm.design'))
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
