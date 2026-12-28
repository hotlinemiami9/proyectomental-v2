<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
defineProps<{ showTypography: boolean }>()

const store = useChartsStore()
onMounted(() => store.hydrate())
const design = useState<string>('design')
const typography = useState<string>('horizonTypography')
const compact = useState<boolean>('compactNavigation')
const variants = [
  ['luna', 'Luna'],
  ['aura', 'Aura'],
  ['sol', 'Sol'],
  ['galaxy', 'Vía Láctea'],
  ['horizon', 'Horizonte'],
  ['horizon-panel', 'Horizonte panel'],
] as const
</script>
<template>
  <header class="mast">
    <NuxtLink to="/" class="brand">
      <span class="brand-mark" aria-hidden="true">PM</span>
      <span>ProyectoMental</span>
    </NuxtLink>
    <div v-show="!compact" id="design-controls" class="design-controls">
      <div class="switcher" role="group" aria-label="Versión del diseño">
        <button
          v-for="[id, label] in variants"
          :key="id"
          type="button"
          :aria-pressed="design === id"
          @click="design = id"
        >
          {{ label }}
        </button>
      </div>
      <label v-if="showTypography" class="typography-picker">
        Tipografía
        <select v-model="typography">
          <option value="manrope">Manrope</option>
          <option value="georgia">Georgia</option>
          <option value="fraunces">Fraunces</option>
        </select>
      </label>
    </div>
    <nav class="mast-actions" aria-label="Navegación principal">
      <NuxtLink v-if="$route.path !== '/'" to="/" class="home-link">Inicio</NuxtLink>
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
        aria-controls="design-controls"
        @click="compact = !compact"
      />
    </nav>
  </header>
</template>
