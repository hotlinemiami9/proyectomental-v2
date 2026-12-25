<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
import type { ChartData, TimeAccuracy } from '~/types/chart'

interface LocationResult {
  id: string
  city: string
  province: string
  country: string
  lat: number
  lng: number
  timezone: string
}

const store = useChartsStore()
const hydrated = ref(false)
const step = ref(1)
const locationQuery = ref('')
const locationResults = ref<LocationResult[]>([])
const selectedLocation = ref<LocationResult | null>(null)
const searching = ref(false)
const submitting = ref(false)
const serverError = ref('')

const form = reactive({
  name: '',
  date: '',
  time: '',
  timeAccuracy: 'exact' as TimeAccuracy,
})

const errors = reactive<Record<string, string>>({})
const heading = useTemplateRef('heading')
watch(step, () => heading.value?.focus({ preventScroll: true }), { flush: 'post' })

onMounted(() => {
  hydrated.value = true
})

const today = new Date().toISOString().slice(0, 10)

const reviewDate = computed(() =>
  form.date
    ? new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(new Date(form.date + 'T12:00:00'))
    : '',
)
const selectedLabel = computed(() => {
  if (!selectedLocation.value) return ''
  return [
    selectedLocation.value.city,
    selectedLocation.value.province,
    selectedLocation.value.country,
  ]
    .filter(Boolean)
    .join(', ')
})

function validateStepOne() {
  errors.name = form.name.trim() ? '' : 'Escribe el nombre que aparecerá en la carta.'
  errors.date = form.date ? '' : 'Indica la fecha de nacimiento.'
  if (form.date && form.date > today) errors.date = 'La fecha no puede ser futura.'
  if (form.date && form.date < '1900-01-01') errors.date = 'Indica una fecha a partir de 1900.'
  errors.time = form.time ? '' : 'Indica la hora de nacimiento.'
  return !errors.name && !errors.date && !errors.time
}

watch(locationQuery, (query, _, onCleanup) => {
  const term = query.trim()
  if (term) selectedLocation.value = null
  locationResults.value = []
  searching.value = term.length >= 2
  serverError.value = ''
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
        serverError.value = 'No se pudo buscar la ciudad. Vuelve a intentarlo.'
    } finally {
      if (!controller.signal.aborted) searching.value = false
    }
  }, 250)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

function selectLocation(location: LocationResult) {
  selectedLocation.value = location
  locationResults.value = []
  locationQuery.value = ''
}

function clearLocation() {
  selectedLocation.value = null
  locationQuery.value = ''
}

function nextStep() {
  if (step.value === 1 && !validateStepOne()) {
    nextTick(() => document.querySelector<HTMLElement>('#birth [aria-invalid="true"]')?.focus())
    return
  }
  if (step.value === 2 && !selectedLocation.value) {
    serverError.value = 'Selecciona una ciudad de la lista para continuar.'
    return
  }
  serverError.value = ''
  step.value = Math.min(3, step.value + 1)
}

function previousStep() {
  serverError.value = ''
  step.value = Math.max(1, step.value - 1)
}

async function submit() {
  if (submitting.value || !selectedLocation.value || !validateStepOne()) return

  submitting.value = true
  serverError.value = ''

  try {
    const chart = await $fetch<ChartData>('/api/chart', {
      method: 'POST',
      body: {
        name: form.name.trim(),
        date: form.date,
        time: form.time,
        timeAccuracy: form.timeAccuracy,
        city: selectedLocation.value.city,
        country: selectedLocation.value.country,
        lat: selectedLocation.value.lat,
        lng: selectedLocation.value.lng,
        timezone: selectedLocation.value.timezone,
      },
    })

    const saved = store.save(chart)
    await navigateTo(`/carta/${saved.id}`)
  } catch (error) {
    const fetchError = error as { data?: { statusMessage?: string; message?: string } }
    serverError.value =
      fetchError.data?.statusMessage ?? fetchError.data?.message ?? 'No se pudo calcular la carta.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section id="birth" class="birth" :data-hydrated="hydrated">
    <header class="form-heading">
      <h2 ref="heading" tabindex="-1">
        {{ ['Datos de nacimiento', 'Lugar de nacimiento', 'Revisa tus datos'][step - 1] }}
      </h2>
      <span class="progress-label"><span class="sr-only">Paso </span>{{ step }} de 3</span>
    </header>
    <div class="progress-rule" aria-hidden="true">
      <span :style="{ width: (step / 3) * 100 + '%' }" />
    </div>
    <form novalidate @submit.prevent="step < 3 ? nextStep() : submit()">
      <div v-if="step === 1" class="personal-fields">
        <div>
          <label for="birth-name" class="field-title">Nombre</label>
          <input
            id="birth-name"
            v-model="form.name"
            :aria-invalid="Boolean(errors.name)"
            :aria-describedby="errors.name ? 'error-name' : undefined"
            class="field"
            type="text"
            maxlength="80"
            autocomplete="name"
            placeholder="Nombre para la carta"
          />
          <p v-if="errors.name" id="error-name" role="alert" class="mt-1 text-sm text-red-300">
            {{ errors.name }}
          </p>
        </div>

        <div class="dates grid grid-cols-2 gap-4">
          <div>
            <label for="birth-date" class="field-title">Fecha</label>
            <input
              id="birth-date"
              v-model="form.date"
              :aria-invalid="Boolean(errors.date)"
              :aria-describedby="errors.date ? 'error-date' : undefined"
              class="field"
              type="date"
              min="1900-01-01"
              :max="today"
            />
            <p v-if="errors.date" id="error-date" role="alert" class="mt-1 text-xs text-red-300">
              {{ errors.date }}
            </p>
          </div>
          <div>
            <label for="birth-time" class="field-title">Hora</label>
            <input
              id="birth-time"
              v-model="form.time"
              :aria-invalid="Boolean(errors.time)"
              :aria-describedby="errors.time ? 'error-time' : undefined"
              class="field"
              type="time"
            />
            <p v-if="errors.time" id="error-time" role="alert" class="mt-1 text-xs text-red-300">
              {{ errors.time }}
            </p>
          </div>
        </div>

        <fieldset>
          <legend class="field-title">¿La hora es exacta o aproximada?</legend>
          <div class="accuracy">
            <label v-for="option in ['exact', 'approximate'] as const" :key="option">
              <input v-model="form.timeAccuracy" type="radio" name="accuracy" :value="option" />
              {{ option === 'exact' ? 'Exacta' : 'Aproximada' }}
            </label>
          </div>
          <p v-if="form.timeAccuracy === 'approximate'" class="mt-1 text-sm text-moon-300">
            Te indicaremos qué cambia si naciste hasta media hora antes o después.
          </p>
        </fieldset>
      </div>

      <div v-else-if="step === 2" class="space-y-4">
        <div v-if="selectedLocation">
          <p class="field-title">Lugar seleccionado</p>
          <p class="mt-2 text-lg">{{ selectedLabel }}</p>
          <p class="mt-1 text-xs text-moon-500">Zona horaria: {{ selectedLocation.timezone }}</p>
          <button
            type="button"
            class="mt-3 text-sm text-gold-300 underline-offset-4 hover:underline"
            @click="clearLocation"
          >
            Cambiar lugar
          </button>
        </div>

        <div v-else>
          <label for="birth-city" class="field-title">Ciudad de nacimiento</label>
          <input
            id="birth-city"
            v-model="locationQuery"
            class="field"
            type="search"
            autocomplete="off"
            placeholder="Busca una ciudad"
            aria-describedby="city-help"
          />
          <p id="city-help" class="mt-2 text-xs text-moon-500">
            Escribe al menos dos letras y elige una ciudad de la lista.
          </p>
          <p v-if="searching" class="mt-3 text-sm text-moon-300" aria-live="polite">Buscando…</p>
          <ul v-else-if="locationResults.length" class="mt-3 space-y-1">
            <li v-for="location in locationResults" :key="location.id">
              <button
                type="button"
                class="w-full border-b border-white/15 py-3 text-left text-sm hover:bg-white/5"
                @click="selectLocation(location)"
              >
                <span class="text-moon-100">{{ location.city }}</span>
                <span class="text-moon-500">
                  · {{ [location.province, location.country].filter(Boolean).join(', ') }}</span
                >
              </button>
            </li>
          </ul>
          <p
            v-else-if="locationQuery.trim().length >= 2 && !serverError"
            class="mt-3 text-sm text-moon-500"
          >
            No encontramos esa ciudad. Prueba con otro nombre.
          </p>
        </div>
      </div>

      <div v-else>
        <dl class="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-moon-500">Nombre</dt>
            <dd class="mt-1">{{ form.name }}</dd>
          </div>
          <div>
            <dt class="text-moon-500">Fecha y hora</dt>
            <dd class="mt-1">{{ reviewDate }} · {{ form.time }} h</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-moon-500">Lugar</dt>
            <dd class="mt-1">{{ selectedLabel }}</dd>
          </div>
        </dl>
        <p
          v-if="form.timeAccuracy === 'approximate'"
          class="mt-4 text-sm leading-relaxed text-gold-300"
        >
          Has indicado una hora aproximada. Calcularemos la carta y marcaremos qué datos pueden
          variar en un margen de 30 minutos.
        </p>
      </div>

      <p
        v-if="serverError"
        class="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200"
        role="alert"
      >
        {{ serverError }}
      </p>

      <div class="actions">
        <button
          v-if="step > 1"
          type="button"
          class="rounded-full px-4 py-2 text-sm text-moon-300 transition-colors hover:text-moon-100"
          @click="previousStep"
        >
          Atrás
        </button>

        <button type="submit" class="forward" :disabled="submitting">
          {{ step < 3 ? 'Continuar' : submitting ? 'Calculando…' : 'Calcular mi carta' }}
          <UIcon v-if="step < 3" name="i-lucide-arrow-right" />
        </button>
      </div>
    </form>
    <p class="privacy">Tu carta se guarda solo en este navegador.</p>
  </section>
</template>
