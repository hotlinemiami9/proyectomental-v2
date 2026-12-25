<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
const store = useChartsStore()
onMounted(() => store.hydrate())
const design = useState<string>('design')
const variants = [
  ['luna', 'Luna'],
  ['aura', 'Aura'],
  ['sol', 'Sol'],
  ['galaxy', 'Vía Láctea'],
  ['orion', 'Orión'],
  ['horizon', 'Horizonte'],
] as const
</script>
<template>
  <header class="mast">
    <NuxtLink to="/" class="brand">
      <svg
        width="37"
        height="37"
        viewBox="0 0 40 40"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="20" cy="20" r="15" stroke-width="1.25" />
        <path d="M20 5a15 15 0 0 0 0 30C6 29 6 11 20 5Z" fill="currentColor" stroke="none" />
        <ellipse cx="20" cy="20" rx="21" ry="6" transform="rotate(-32 20 20)" />
        <circle cx="33" cy="8" r="2" fill="currentColor" stroke="none" /></svg
      >ProyectoMental</NuxtLink
    >
    <div class="switcher" role="group" aria-label="Versión del diseño">
      <button
        v-for="[id, label] in variants"
        :key="id"
        :aria-pressed="design === id"
        @click="design = id"
      >
        {{ label }}
      </button>
    </div>
    <nav class="flex items-center gap-7 text-sm" aria-label="Navegación principal">
      <NuxtLink v-if="$route.path !== '/'" to="/" class="home-link">Inicio</NuxtLink>
      <NuxtLink to="/cartas" class="library-link"
        ><UIcon name="i-lucide-bookmark" />Mis cartas
        <span v-if="store.count">{{ store.count }}</span></NuxtLink
      >
    </nav>
  </header>
</template>
