<script setup lang="ts">
const design = useState('design', () => 'luna')
const typography = useState('horizonTypography', () => 'manrope')
const compact = useState('compactNavigation', () => false)
const isHorizon = computed(() => design.value === 'horizon' || design.value === 'horizon-panel')
const starScene = computed(() => (isHorizon.value ? 'horizon' : design.value))

onMounted(() => {
  try {
    const savedDesign = localStorage.getItem('pm.design')
    design.value = savedDesign === 'orion' ? 'horizon' : savedDesign || 'luna'
    const savedTypography = localStorage.getItem('pm.horizonTypography')
    if (savedTypography === 'georgia' || savedTypography === 'fraunces') {
      typography.value = savedTypography
    }
  } catch {
    /* Storage is optional. */
  }
})
watch([design, typography], ([designValue, typographyValue]) => {
  try {
    localStorage.setItem('pm.design', designValue)
    localStorage.setItem('pm.horizonTypography', typographyValue)
  } catch {
    /* Keep the in-memory selection. */
  }
})
</script>
<template>
  <UApp>
    <div
      class="universe dark"
      :data-design="design"
      :data-star-scene="starScene"
      :data-typography="isHorizon ? typography : undefined"
      :data-compact-nav="compact || undefined"
    >
      <LazyStarSky
        v-if="starScene === 'galaxy' || starScene === 'horizon'"
        :key="starScene"
        :design="starScene"
      />
      <NuxtRouteAnnouncer />
      <SiteHeader :show-typography="isHorizon" />
      <NuxtPage />
    </div>
  </UApp>
</template>
