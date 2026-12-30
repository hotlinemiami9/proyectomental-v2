<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'

const { t } = useI18n()
const route = useRoute()
const landing = computed(() => route.name === 'index')
const versions = [
  { path: '/', label: 'sky.horizon' },
  { path: '/ondas', label: 'sky.waves' },
  { path: '/deriva', label: 'sky.drift' },
]
const store = useChartsStore()
onMounted(() => store.hydrate())
const compact = ref(false)
</script>
<template>
  <header class="mast">
    <NuxtLink to="/" class="brand">
      <span class="brand-mark" aria-hidden="true">PM</span>
      <span>ProyectoMental</span>
    </NuxtLink>
    <div v-show="!compact" id="sky-controls" class="sky-controls">
      <nav v-if="landing" class="sky-versions" :aria-label="t('sky.versions')">
        <NuxtLink v-for="version in versions" :key="version.path" :to="version.path">
          {{ t(version.label) }}
        </NuxtLink>
      </nav>
      <SkyControls v-if="!compact" />
    </div>
    <nav class="mast-actions" aria-label="Navegación principal">
      <NuxtLink v-if="!landing" to="/" class="home-link">Inicio</NuxtLink>
      <NuxtLink to="/cartas" class="library-link"
        ><UIcon name="i-lucide-bookmark" />Mis cartas
        <span v-if="store.count">{{ store.count }}</span></NuxtLink
      >
      <UButton
        variant="ghost"
        color="neutral"
        :icon="compact ? 'i-lucide-chevron-down' : 'i-lucide-chevron-up'"
        :aria-label="compact ? 'Ampliar navegación' : 'Reducir navegación'"
        :title="compact ? 'Ampliar navegación' : 'Reducir navegación'"
        :aria-expanded="!compact"
        aria-controls="sky-controls"
        @click="compact = !compact"
      />
    </nav>
  </header>
</template>
