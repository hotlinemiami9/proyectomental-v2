<script setup lang="ts">
import type { LocationResult } from '~/types/location'
defineProps<{ invalid: boolean }>()
const emit = defineEmits<{ edit: [] }>()
const selectedLocation = defineModel<LocationResult | null>({ required: true })
const locationQuery = ref('')
const locationResults = ref<LocationResult[]>([])
const searching = ref(false)
const searchError = ref('')
const cityInput = useTemplateRef('cityInput')
const changeCityButton = useTemplateRef('changeCityButton')
const expanded = ref(false)
const active = ref(-1)
const above = ref(false)
const available = ref(220)
const open = computed(() => expanded.value && locationQuery.value.trim().length >= 2)

const selectedLabel = computed(() => {
  if (!selectedLocation.value) return ''
  return [
    selectedLocation.value.city,
    selectedLocation.value.province,
    selectedLocation.value.country,
  ]
    .filter((part, index, parts) => part && parts.indexOf(part) === index)
    .join(', ')
})

// Use the portion of the screen above the on-screen keyboard.
function positionList() {
  const box = cityInput.value?.getBoundingClientRect()
  if (!box) return
  const viewport = window.visualViewport
  const top = viewport?.offsetTop ?? 0
  const bottom = top + (viewport?.height ?? window.innerHeight)
  const below = bottom - box.bottom
  above.value = below < 234 && box.top - top > below
  available.value = Math.max(48, Math.min(220, (above.value ? box.top - top : below) - 14))
}

watch(open, (visible, _, onCleanup) => {
  if (!visible) return
  positionList()
  const viewport = window.visualViewport
  window.addEventListener('resize', positionList)
  window.addEventListener('scroll', positionList)
  viewport?.addEventListener('resize', positionList)
  viewport?.addEventListener('scroll', positionList)
  onCleanup(() => {
    window.removeEventListener('resize', positionList)
    window.removeEventListener('scroll', positionList)
    viewport?.removeEventListener('resize', positionList)
    viewport?.removeEventListener('scroll', positionList)
  })
})

function editQuery() {
  expanded.value = true
  emit('edit')
}

function closeList() {
  expanded.value = false
  active.value = -1
}

function onKey(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    closeList()
    return
  }
  if (event.key === 'Enter' && open.value) {
    event.preventDefault()
    const result = locationResults.value[active.value]
    if (result) selectLocation(result)
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const count = locationResults.value.length
  if (!count) return
  event.preventDefault()
  expanded.value = true
  active.value =
    event.key === 'ArrowDown'
      ? (active.value + 1) % count
      : active.value <= 0
        ? count - 1
        : active.value - 1
  nextTick(() =>
    document.getElementById('place-' + active.value)?.scrollIntoView({ block: 'nearest' }),
  )
}

watch(locationQuery, (query, _, onCleanup) => {
  const term = query.trim()
  active.value = -1
  locationResults.value = []
  searching.value = term.length >= 2
  searchError.value = ''
  if (!searching.value) return
  const controller = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const response = await $fetch<{ results: LocationResult[] }>('/api/locations', {
        query: { q: term },
        signal: controller.signal,
      })
      if (!controller.signal.aborted) locationResults.value = response.results
    } catch {
      if (!controller.signal.aborted)
        searchError.value = 'No se pudo buscar el lugar. Vuelve a intentarlo.'
    } finally {
      if (!controller.signal.aborted) searching.value = false
    }
  }, 250)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

async function selectLocation(location: LocationResult) {
  selectedLocation.value = location
  closeList()
  emit('edit')
  locationResults.value = []
  locationQuery.value = ''
  await nextTick()
  changeCityButton.value?.focus({ preventScroll: true })
}

async function clearLocation() {
  emit('edit')
  selectedLocation.value = null
  locationQuery.value = ''
  await nextTick()
  cityInput.value?.focus()
}
</script>
<template>
  <label for="birth-city" class="field-title">Lugar de nacimiento</label>
  <div class="place-control">
    <button
      v-if="selectedLocation"
      id="birth-city"
      ref="changeCityButton"
      type="button"
      class="field place-choice"
      :title="selectedLabel"
      aria-label="Cambiar lugar"
      aria-describedby="place-name"
      @click="clearLocation"
    >
      <span id="place-name" class="sr-only">{{ selectedLabel }}</span>
      <span class="place-summary" aria-hidden="true">
        <span>{{ selectedLocation.city }}</span>
        <span v-if="selectedLocation.country !== selectedLocation.city">{{
          selectedLocation.country
        }}</span>
      </span>
      <UIcon name="i-lucide-pencil" aria-hidden="true" />
    </button>
    <template v-else>
      <input
        id="birth-city"
        ref="cityInput"
        v-model="locationQuery"
        class="field"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="open"
        :aria-controls="open ? 'place-list' : undefined"
        :aria-activedescendant="active >= 0 ? 'place-' + active : undefined"
        autocomplete="off"
        placeholder="Ciudad o municipio"
        maxlength="100"
        :aria-invalid="invalid"
        :aria-describedby="invalid ? 'error-city' : undefined"
        required
        @input="editQuery"
        @focus="expanded = true"
        @click="expanded = true"
        @blur="closeList"
        @keydown="onKey"
      />
      <div
        v-if="open"
        class="place-popup"
        :class="{ 'place-above': above }"
        :style="{ '--menu-height': available + 'px' }"
        @mousedown.prevent
      >
        <div class="place-scroll">
          <ul id="place-list" role="listbox" aria-label="Localidades">
            <li
              v-for="(location, index) in locationResults"
              :id="'place-' + index"
              :key="location.id"
              role="option"
              :aria-selected="index === active"
              @click="selectLocation(location)"
            >
              <span>{{ location.city }}</span>
              <small>{{ [location.province, location.country].filter(Boolean).join(', ') }}</small>
            </li>
          </ul>
          <p v-if="!locationResults.length" role="status">
            {{
              searching
                ? 'Buscando…'
                : searchError || 'No encontramos esa localidad. Prueba con otro nombre.'
            }}
          </p>
        </div>
      </div>
    </template>
  </div>
</template>
