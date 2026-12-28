<script setup lang="ts">
import { getHorizonFont, horizonBodyFonts, horizonHeadingFonts } from '~/utils/horizon-fonts'

const design = useState('design', () => 'luna')
const typography = useState<string>('horizonTypography', () => horizonHeadingFonts[0].id)
const bodyTypography = useState<string>('horizonBodyTypography', () => horizonBodyFonts[0].id)
const isHorizon = computed(() => design.value === 'horizon' || design.value === 'horizon-panel')
const starScene = computed(() => (isHorizon.value ? 'horizon' : design.value))
const fontStyles = computed(() => {
  if (!isHorizon.value) return undefined
  const heading = getHorizonFont(horizonHeadingFonts, typography.value)
  return {
    '--horizon-heading': heading.family,
    '--horizon-heading-weight': heading.headingWeight,
    '--horizon-body': getHorizonFont(horizonBodyFonts, bodyTypography.value).family,
  }
})

onMounted(() => {
  try {
    const savedDesign = localStorage.getItem('pm.design')
    design.value = savedDesign === 'orion' ? 'horizon' : savedDesign || 'luna'
    typography.value = getHorizonFont(
      horizonHeadingFonts,
      localStorage.getItem('pm.horizonTypography'),
    ).id
    bodyTypography.value = getHorizonFont(
      horizonBodyFonts,
      localStorage.getItem('pm.horizonBodyTypography'),
    ).id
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
