<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'

const store = useChartsStore()
const query = ref('')
const matches = computed(() =>
  store.charts.filter(({ chart }) =>
    [chart.input.name, chart.input.city, chart.summary.typeLabel]
      .join(' ')
      .toLocaleLowerCase('es')
      .includes(query.value.trim().toLocaleLowerCase('es')),
  ),
)
const ready = ref(false)

onMounted(() => {
  store.hydrate()
  ready.value = true
})

function formatDate(value: string) {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

const dialogOpen = ref(false)
const action = ref<'rename' | 'remove'>('rename')
const currentId = ref('')
const draftName = ref('')
function edit(id: string, mode: 'rename' | 'remove') {
  const saved = store.find(id)
  if (!saved) return
  action.value = mode
  currentId.value = id
  draftName.value = saved.chart.input.name
  dialogOpen.value = true
}
function applyChange() {
  if (action.value === 'remove') store.remove(currentId.value)
  else if (draftName.value.trim()) store.rename(currentId.value, draftName.value)
  else return
  dialogOpen.value = false
}
</script>

<template>
  <main class="mx-auto w-full max-w-5xl px-5 pb-20 sm:px-8">
    <header class="collection">
      <div>
        <h1 class="font-serif text-5xl sm:text-6xl">Mis cartas</h1>
        <p class="mt-4 text-moon-300">Las cartas se guardan en este navegador.</p>
      </div>
      <UButton v-if="ready && store.count" to="/" size="lg" icon="i-lucide-plus"
        >Nueva carta</UButton
      >
    </header>
    <p v-if="!ready" class="mt-10 text-sm text-moon-500">Cargando…</p>
    <section v-else-if="!store.count" class="mt-12 border-t border-white/20 py-10">
      <h2 class="font-serif text-3xl">Aún no has guardado ninguna carta.</h2>
      <UButton to="/" class="mt-6" size="lg">Calcular mi primera carta</UButton>
    </section>
    <div v-else class="mt-10 grid gap-5">
      <UInput
        v-model="query"
        type="search"
        size="xl"
        aria-label="Buscar cartas"
        icon="i-lucide-search"
        placeholder="Buscar por nombre, ciudad o tipo"
      />
      <p v-if="!matches.length" role="status">No hay cartas que coincidan con tu búsqueda.</p>
      <div v-else class="archive">
        <article v-for="saved in matches" :key="saved.id" class="archive-row">
          <div>
            <h2>
              <NuxtLink :to="`/carta/${saved.id}`">{{ saved.chart.input.name }}</NuxtLink>
            </h2>
            <p>
              {{ formatDate(saved.chart.input.date) }} · {{ saved.chart.input.city }},
              {{ saved.chart.input.country }}
            </p>
          </div>
          <p>{{ saved.chart.summary.typeLabel }} · Perfil {{ saved.chart.summary.profile }}</p>
          <div class="archive-actions flex items-center gap-2">
            <UButton
              :to="`/carta/${saved.id}`"
              variant="link"
              trailing-icon="i-lucide-arrow-up-right"
              >Abrir</UButton
            >
            <UDropdownMenu
              portal=".universe"
              :content="{ align: 'end' }"
              :items="[
                { label: 'Renombrar', onSelect: () => edit(saved.id, 'rename') },
                { label: 'Duplicar', onSelect: () => store.duplicate(saved.id) },
                { label: 'Eliminar', color: 'error', onSelect: () => edit(saved.id, 'remove') },
              ]"
            >
              <UButton
                variant="ghost"
                color="neutral"
                size="lg"
                icon="i-lucide-ellipsis"
                :aria-label="`Opciones de ${saved.chart.input.name}`"
              />
            </UDropdownMenu>
          </div>
        </article>
      </div>
    </div>
    <UModal
      v-model:open="dialogOpen"
      portal=".universe"
      :title="action === 'rename' ? 'Renombrar carta' : 'Eliminar carta'"
      :description="
        action === 'remove'
          ? `Se eliminará la carta de ${draftName} de este navegador. Esta acción no se puede deshacer.`
          : 'El nuevo nombre también aparecerá en la carta.'
      "
      :close="false"
    >
      <template #body>
        <form @submit.prevent="applyChange">
          <label v-if="action === 'rename'" class="field-title mb-6"
            >Nombre de la carta
            <input v-model="draftName" type="text" class="field" maxlength="80" required />
          </label>
          <div class="flex justify-end gap-3">
            <UButton type="button" variant="ghost" color="neutral" @click="dialogOpen = false"
              >Cancelar</UButton
            >
            <UButton
              type="submit"
              :color="action === 'remove' ? 'error' : 'primary'"
              :disabled="action === 'rename' && !draftName.trim()"
              >{{ action === 'rename' ? 'Guardar' : 'Eliminar' }}</UButton
            >
          </div>
        </form>
      </template>
    </UModal>
  </main>
</template>
