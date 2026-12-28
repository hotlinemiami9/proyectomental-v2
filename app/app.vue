<script setup lang="ts">
const design = useState('design', () => 'luna')
onMounted(() => {
  try {
    const savedDesign = localStorage.getItem('pm.design')
    design.value = savedDesign === 'orion' ? 'horizon' : savedDesign || 'luna'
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
        v-if="design === 'galaxy' || design === 'horizon'"
        :key="design"
        :design="design"
      />
      <NuxtRouteAnnouncer />
      <SiteHeader />
      <NuxtPage />
    </div>
  </UApp>
</template>
