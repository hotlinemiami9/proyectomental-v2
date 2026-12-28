<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
import { horizonBodyFonts, horizonHeadingFonts } from '~/utils/horizon-fonts'
defineProps<{ showTypography: boolean }>()

const store = useChartsStore()
onMounted(() => store.hydrate())
const design = useState<string>('design')
const typography = useState<string>('horizonTypography')
const bodyTypography = useState<string>('horizonBodyTypography')
const compact = ref(false)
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
      <div v-if="showTypography" class="typography-picker" role="group" aria-label="Tipografía">
        <div>
          <label for="heading-typography">Títulos</label>
          <select id="heading-typography" v-model="typography">
            <option v-for="font in horizonHeadingFonts" :key="font.id" :value="font.id">
              {{ font.label }}
            </option>
          </select>
        </div>
        <div>
          <label for="body-typography">Texto</label>
          <select id="body-typography" v-model="bodyTypography">
            <option v-for="font in horizonBodyFonts" :key="font.id" :value="font.id">
              {{ font.label }}
            </option>
          </select>
        </div>
      </div>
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
