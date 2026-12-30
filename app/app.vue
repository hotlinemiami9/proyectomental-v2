<script setup lang="ts">
import { skyPreset, restoreSky } from '~/utils/sky-settings'
const sky = useState('sky', () => skyPreset('atmospheric'))

onMounted(() => {
  try {
    sky.value = restoreSky(localStorage.getItem('pm.sky'))
  } catch {
    /* Storage is optional. */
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
    <div class="universe dark">
      <LazyStarSky />
      <NuxtRouteAnnouncer />
      <SiteHeader />
      <NuxtPage />
    </div>
  </UApp>
</template>
