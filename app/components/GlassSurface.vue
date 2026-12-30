<script setup lang="ts">
import buttonPreview from '~/assets/glass/button.webp?inline'
import mobileButtonPreview from '~/assets/glass/button-mobile.webp?inline'
import titlePreview from '~/assets/glass/title.webp?inline'
import mobileTitlePreview from '~/assets/glass/title-mobile.webp?inline'

defineProps<{ title?: boolean }>()
</script>
<template>
  <picture class="glass-image" aria-hidden="true">
    <source media="(max-width: 960px)" :srcset="title ? mobileTitlePreview : mobileButtonPreview" />
    <img :src="title ? titlePreview : buttonPreview" alt="" />
  </picture>
</template>
