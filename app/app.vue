<script setup lang="ts">
const design = useState('design', () => 'luna')
onMounted(() => {
  try {
    design.value = localStorage.getItem('pm.design') || 'luna'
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
      <LazyStarSky
        v-if="design === 'orion' || design === 'galaxy' || design === 'horizon'"
        :key="design"
        :design="design"
      />
      <NuxtRouteAnnouncer />
      <SiteHeader />
      <NuxtPage />
    </div>
  </UApp>
</template>
