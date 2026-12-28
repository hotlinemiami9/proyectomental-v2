<script setup lang="ts">
import { designs, restoreDesign, type Design } from '~/utils/designs'
import { getHorizonFont, horizonHeadingFonts } from '~/utils/horizon-fonts'

const design = useState<Design>('design', () => designs[0][0])
const typography = useState<string>('horizonTypography', () => horizonHeadingFonts[0].id)
const fontStyles = computed(() => {
  const heading = getHorizonFont(horizonHeadingFonts, typography.value)
  return {
    '--horizon-heading': heading.family,
    '--horizon-heading-weight': heading.headingWeight,
  }
})

onMounted(() => {
  try {
    design.value = restoreDesign(localStorage.getItem('pm.design'))
    typography.value = getHorizonFont(
      horizonHeadingFonts,
      localStorage.getItem('pm.horizonTypography'),
    ).id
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
      :data-typography="typography"
      :style="fontStyles"
    >
      <LazyStarSky />
      <NuxtRouteAnnouncer />
      <SiteHeader />
      <NuxtPage />
    </div>
  </UApp>
</template>
