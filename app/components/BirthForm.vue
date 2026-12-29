<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
import type { LocationResult } from '~/types/location'
import type { ChartData } from '~/types/chart'
import { formatBirthDate, parseBirthDate, parseBirthTime } from '~~/shared/utils/birth-formats'

const store = useChartsStore()
const hydrated = ref(false)
const selectedLocation = ref<LocationResult | null>(null)
const submitting = ref(false)
const serverError = ref('')

const form = reactive({
  name: '',
  date: '',
  time: '',
})

const errors = reactive<Record<string, string>>({})
const formElement = useTemplateRef('formElement')

onMounted(() => {
  hydrated.value = true
})

const today = new Date().toISOString().slice(0, 10)

function normalizeDateField() {
  const date = parseBirthDate(form.date)
  if (date) form.date = formatBirthDate(date)
}

function normalizeTimeField() {
  const time = parseBirthTime(form.time)
  if (time) form.time = time
}

function validateDetails(date: string | null, time: string | null) {
  errors.name = form.name.trim() ? '' : 'Escribe tu nombre.'
  errors.date = date ? '' : form.date ? 'Fecha no válida.' : 'Escribe la fecha.'
  if (date && date > today) errors.date = 'Fecha futura.'
  if (date && date < '1900-01-01') errors.date = 'Desde 1900.'
  errors.time = time ? '' : form.time ? 'De 00:00 a 23:59.' : 'Escribe la hora.'
  return !errors.name && !errors.date && !errors.time
}

function editPlace() {
  errors.city = ''
  serverError.value = ''
}

function validateCity() {
  errors.city = selectedLocation.value ? '' : 'Elige un lugar de la lista.'
  return !errors.city
}

async function focusFirstError() {
  await nextTick()
  formElement.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

async function submit() {
  if (submitting.value) return
  serverError.value = ''
  const location = selectedLocation.value
  const date = parseBirthDate(form.date)
  const time = parseBirthTime(form.time)
  const detailsValid = validateDetails(date, time)
  const cityValid = validateCity()
  if (!detailsValid || !cityValid || !location || !date || !time) {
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
  } catch {
    serverError.value = 'No se pudo calcular. Reinténtalo.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section id="birth" class="birth" :data-hydrated="hydrated">
    <h2 id="birth-heading" class="form-heading">Datos de nacimiento</h2>
    <form
      ref="formElement"
      aria-labelledby="birth-heading"
      novalidate
      @input="serverError = ''"
      @submit.prevent="submit"
    >
      <fieldset class="personal-fields" :disabled="submitting">
        <div>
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
            @input="errors.name = ''"
          />
          <p id="error-name" role="alert" class="field-error">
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
              required
              type="text"
              inputmode="numeric"
              autocomplete="bday"
              maxlength="10"
              placeholder="DD/MM/AAAA"
              @input="errors.date = ''"
              @blur="normalizeDateField"
            />
            <p id="error-date" role="alert" class="field-error">
              {{ errors.date }}
            </p>
          </div>
          <div>
            <label for="birth-time" class="field-title">Hora (24h)</label>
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
              @input="errors.time = ''"
              @blur="normalizeTimeField"
            />
            <p id="error-time" role="alert" class="field-error">
              {{ errors.time }}
            </p>
          </div>
        </div>

        <div>
          <BirthPlace
            v-model="selectedLocation"
            :invalid="Boolean(errors.city)"
            @edit="editPlace"
          />
          <p id="error-city" role="alert" class="field-error">{{ errors.city || serverError }}</p>
        </div>
      </fieldset>

      <div class="actions">
        <button type="submit" class="forward" :disabled="submitting">
          {{ submitting ? 'Calculando…' : 'Calcular mi carta' }}
        </button>
      </div>
    </form>
  </section>
</template>
