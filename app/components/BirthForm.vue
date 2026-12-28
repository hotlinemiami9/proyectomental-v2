<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
import type { ChartData } from '~/types/chart'
import { formatBirthDate, parseBirthDate, parseBirthTime } from '~~/shared/utils/birth-formats'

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
const design = useState<string>('design')
const isArchive = computed(() => design.value === 'horizon-panel')
const archiveVersion = ref<'steps' | 'panel' | 'minimal'>('minimal')
const hasSteps = computed(() => isArchive.value && archiveVersion.value === 'steps')
const step = ref(1)
const stepTitles = ['Datos de nacimiento', 'Lugar de nacimiento', 'Revisa tus datos'] as const
const hydrated = ref(false)
const locationQuery = ref('')
const locationResults = ref<LocationResult[]>([])
const selectedLocation = ref<LocationResult | null>(null)
const searching = ref(false)
const submitting = ref(false)
const serverError = ref('')
const searchError = ref('')

const form = reactive({
  name: '',
  date: '',
  time: '',
})

const errors = reactive<Record<string, string>>({})
const formElement = useTemplateRef('formElement')
const cityInput = useTemplateRef('cityInput')
const changeCityButton = useTemplateRef('changeCityButton')
const heading = useTemplateRef('heading')
watch([isArchive, archiveVersion], () => {
  step.value = 1
})

onMounted(() => {
  hydrated.value = true
})

const today = new Date().toISOString().slice(0, 10)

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

function normalizeDateField() {
  const date = parseBirthDate(form.date)
  if (date) form.date = formatBirthDate(date)
}

function normalizeTimeField() {
  const time = parseBirthTime(form.time)
  if (time) form.time = time
}

function validateDetails(date: string | null, time: string | null) {
  errors.name = form.name.trim() ? '' : 'Escribe el nombre que aparecerá en la carta.'
  errors.date = date ? '' : 'Indica una fecha válida en formato DD/MM/AAAA.'
  if (date && date > today) errors.date = 'La fecha no puede ser futura.'
  if (date && date < '1900-01-01') errors.date = 'Indica una fecha a partir de 1900.'
  errors.time = time ? '' : 'Indica una hora válida entre 00:00 y 23:59.'
  return !errors.name && !errors.date && !errors.time
}

function validateCity() {
  errors.city = selectedLocation.value ? '' : 'Selecciona una ciudad de la lista.'
  return !errors.city
}

async function showStep(value: number) {
  step.value = value
  await nextTick()
  heading.value?.focus()
}

async function focusFirstError() {
  await nextTick()
  const invalidFields = formElement.value?.querySelectorAll<HTMLElement>('[aria-invalid="true"]')
  if (!invalidFields) return
  Array.from(invalidFields)
    .find((field) => field.getClientRects().length)
    ?.focus()
}

watch(locationQuery, (query, _, onCleanup) => {
  const term = query.trim()
  if (term) selectedLocation.value = null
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
        searchError.value = 'No se pudo buscar la ciudad. Vuelve a intentarlo.'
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
  errors.city = ''
  locationResults.value = []
  locationQuery.value = ''
  await nextTick()
  changeCityButton.value?.focus({ preventScroll: true })
}

async function clearLocation() {
  selectedLocation.value = null
  locationQuery.value = ''
  await nextTick()
  cityInput.value?.focus()
}

async function submit() {
  if (submitting.value) return
  serverError.value = ''
  const location = selectedLocation.value
  const date = parseBirthDate(form.date)
  const time = parseBirthTime(form.time)
  if (hasSteps.value && step.value < 3) {
    const valid = step.value === 1 ? validateDetails(date, time) : validateCity()
    if (valid) await showStep(step.value + 1)
    else await focusFirstError()
    return
  }
  const detailsValid = validateDetails(date, time)
  const cityValid = validateCity()
  if (!detailsValid || !cityValid || !location || !date || !time) {
    if (hasSteps.value) await showStep(detailsValid ? 2 : 1)
    await focusFirstError()
    return
  }

  submitting.value = true

  try {
    const chart = await $fetch<ChartData>('/api/chart', {
      method: 'POST',
      body: {
        name: form.name.trim(),
        date,
        time,
        timeAccuracy: 'exact',
        city: location.city,
        country: location.country,
        lat: location.lat,
        lng: location.lng,
        timezone: location.timezone,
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
  <section
    id="birth"
    class="birth"
    :data-hydrated="hydrated"
    :data-form-version="isArchive ? archiveVersion : undefined"
  >
    <div v-if="isArchive" class="archive-version">
      <label for="archive-version">Versión del formulario</label>
      <select id="archive-version" v-model="archiveVersion" :disabled="submitting">
        <option value="steps">Original · Tres pasos</option>
        <option value="panel">Un paso · Panel anterior</option>
        <option value="minimal">Un paso · Panel simplificado</option>
      </select>
    </div>
    <h2 id="birth-heading" ref="heading" class="form-heading" tabindex="-1">
      {{ hasSteps ? stepTitles[step - 1] : 'Datos de nacimiento' }}
    </h2>
    <div v-if="hasSteps" class="archive-progress">
      <span>Paso {{ step }} de 3</span>
      <progress :value="step" max="3" aria-label="Progreso del formulario" />
    </div>
    <form ref="formElement" aria-labelledby="birth-heading" novalidate @submit.prevent="submit">
      <fieldset class="personal-fields" :disabled="submitting">
        <div v-show="!hasSteps || step === 1">
          <label for="birth-name" class="field-title">Nombre</label>
          <input
            id="birth-name"
            v-model="form.name"
            :aria-invalid="Boolean(errors.name)"
            :aria-describedby="errors.name ? 'error-name' : undefined"
            class="field"
            required
            type="text"
            maxlength="80"
            autocomplete="name"
            placeholder="Ej. Ana"
          />
          <p v-if="errors.name" id="error-name" role="alert" class="mt-1 text-sm text-red-300">
            {{ errors.name }}
          </p>
        </div>

        <div v-show="!hasSteps || step === 1" class="dates grid grid-cols-2 gap-4">
          <div>
            <label for="birth-date" class="field-title">Fecha</label>
            <input
              id="birth-date"
              v-model="form.date"
              :aria-invalid="Boolean(errors.date)"
              :aria-describedby="errors.date ? 'error-date' : undefined"
              class="field"
              required
              type="text"
              inputmode="numeric"
              autocomplete="bday"
              maxlength="10"
              placeholder="DD/MM/AAAA"
              @blur="normalizeDateField"
            />
            <p v-if="errors.date" id="error-date" role="alert" class="mt-1 text-xs text-red-300">
              {{ errors.date }}
            </p>
          </div>
          <div>
            <label for="birth-time" class="field-title">
              Hora <span class="field-hint">(Formato 24h)</span>
            </label>
            <input
              id="birth-time"
              v-model="form.time"
              :aria-invalid="Boolean(errors.time)"
              :aria-describedby="errors.time ? 'error-time' : undefined"
              class="field"
              required
              type="text"
              inputmode="numeric"
              maxlength="5"
              placeholder="HH:MM"
              @blur="normalizeTimeField"
            />
            <p v-if="errors.time" id="error-time" role="alert" class="mt-1 text-xs text-red-300">
              {{ errors.time }}
            </p>
          </div>
        </div>

        <div v-show="!hasSteps || step === 2">
          <div v-if="selectedLocation">
            <p class="field-title">Lugar seleccionado</p>
            <p class="mt-2 text-lg">{{ selectedLabel }}</p>
            <button
              ref="changeCityButton"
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
              ref="cityInput"
              v-model="locationQuery"
              class="field"
              type="search"
              autocomplete="off"
              placeholder="Ciudad o municipio"
              :aria-invalid="Boolean(errors.city)"
              :aria-describedby="errors.city ? 'error-city' : undefined"
              required
            />
            <p v-if="errors.city" id="error-city" role="alert" class="mt-1 text-sm text-red-300">
              {{ errors.city }}
            </p>
            <p v-if="searching" class="mt-3 text-sm text-moon-300" aria-live="polite">Buscando…</p>
            <ul v-else-if="locationResults.length" class="mt-3 max-h-48 space-y-1 overflow-y-auto">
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
              v-else-if="locationQuery.trim().length >= 2 && !searchError"
              class="mt-3 text-sm text-moon-500"
            >
              No encontramos esa ciudad. Prueba con otro nombre.
            </p>
            <p v-if="searchError" role="alert" class="mt-2 text-sm text-red-300">
              {{ searchError }}
            </p>
          </div>
        </div>
        <dl v-if="hasSteps && step === 3" class="archive-review">
          <div>
            <dt>Nombre</dt>
            <dd>{{ form.name }}</dd>
          </div>
          <div>
            <dt>Fecha y hora</dt>
            <dd>{{ form.date }} · {{ form.time }}</dd>
          </div>
          <div>
            <dt>Lugar</dt>
            <dd>{{ selectedLabel }}</dd>
          </div>
        </dl>
      </fieldset>

      <p
        v-if="serverError"
        class="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200"
        role="alert"
      >
        {{ serverError }}
      </p>

      <div class="actions">
        <button
          v-if="hasSteps && step > 1"
          class="archive-back"
          type="button"
          :disabled="submitting"
          @click="showStep(step - 1)"
        >
          Atrás
        </button>
        <button type="submit" class="forward" :disabled="submitting">
          {{
            submitting ? 'Calculando…' : hasSteps && step < 3 ? 'Continuar' : 'Calcular mi carta'
          }}
        </button>
      </div>
    </form>
  </section>
</template>
