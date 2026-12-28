<script setup lang="ts">
import { getHorizonFont } from '~/utils/horizon-fonts'

const design = useState('design', () => 'luna')
const typography = useState('horizonTypography', () => 'manrope')
const bodyTypography = useState('horizonBodyTypography', () => 'manrope')
const compact = useState('compactNavigation', () => false)
const isHorizon = computed(() => design.value === 'horizon' || design.value === 'horizon-panel')
const starScene = computed(() => (isHorizon.value ? 'horizon' : design.value))
const fontStyles = computed(() => {
  if (!isHorizon.value) return undefined
  const heading = getHorizonFont(typography.value)
  return {
    '--horizon-heading': heading.family,
    '--horizon-heading-weight': heading.headingWeight,
    '--horizon-body': getHorizonFont(bodyTypography.value).family,
  }
})

onMounted(() => {
  try {
    const savedDesign = localStorage.getItem('pm.design')
    design.value = savedDesign === 'orion' ? 'horizon' : savedDesign || 'luna'
    typography.value = getHorizonFont(localStorage.getItem('pm.horizonTypography')).id
    bodyTypography.value = getHorizonFont(localStorage.getItem('pm.horizonBodyTypography')).id
  } catch {
    /* Storage is optional. */
  }
})
watch(
  [design, typography, bodyTypography],
  ([designValue, typographyValue, bodyTypographyValue]) => {
    try {
      localStorage.setItem('pm.design', designValue)
      localStorage.setItem('pm.horizonTypography', typographyValue)
      localStorage.setItem('pm.horizonBodyTypography', bodyTypographyValue)
    } catch {
      /* Keep the in-memory selection. */
    }
  },
)
</script>
<template>
  <UApp>
    <div
      class="universe dark"
      :data-design="design"
      :data-star-scene="starScene"
      :data-typography="isHorizon ? typography : undefined"
      :style="fontStyles"
      :data-compact-nav="compact || undefined"
    >
      <LazyStarSky
        v-if="starScene === 'galaxy' || starScene === 'horizon'"
        :key="starScene"
        :design="starScene"
      />
      <NuxtRouteAnnouncer />
      <div class="mast-space">
        <SiteHeader :show-typography="isHorizon" />
      </div>
      <NuxtPage />
    </div>
  </UApp>
</template>
