<script setup lang="ts">
import { useChartsStore } from '~/stores/charts'
import type { LocationResult } from '~/types/location'
import type { ChartData } from '~/types/chart'
import { entryError, formatEntry, type BirthField } from '~/utils/birth-entry'
import { parseBirthDate, parseBirthTime } from '~~/shared/utils/birth-formats'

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

function editEntry(field: BirthField, event: Event) {
  const input = event.target as HTMLInputElement
  const raw = input.value
  const cursor = input.selectionStart ?? raw.length
  const previous = form[field]
  const next = formatEntry(field, raw.trim(), cursor < raw.length)
  if (
    (event as InputEvent).inputType === 'deleteContentBackward' &&
    '/:'.includes(previous[cursor] ?? ' ') &&
    raw.length === previous.length - 1 &&
    cursor < raw.length
  ) {
    input.value = previous
    input.setSelectionRange(cursor, cursor)
    return
  }
  if (next === null) {
    input.value = previous
    const position = Math.max(0, cursor + previous.length - raw.length)
    input.setSelectionRange(position, position)
    return
  }
  form[field] = next
  if (raw !== next) {
    input.value = next
    const position = Math.max(0, cursor + next.length - raw.length)
    input.setSelectionRange(position, position)
  }
  errors[field] = entryError(field, next, false)
}

function chooseEntry(field: BirthField, value: string) {
  form[field] = value
  serverError.value = ''
  finishEntry(field)
}

function finishEntry(field: BirthField) {
  form[field] = formatEntry(field, form[field]) ?? form[field]
  errors[field] = entryError(field, form[field], true)
}

function validateDetails() {
  errors.name = form.name.trim() ? '' : 'Escribe tu nombre.'
  errors.date = entryError('date', form.date, true)
  errors.time = entryError('time', form.time, true)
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
  const detailsValid = validateDetails()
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
            placeholder="Nombre y apellidos"
            @input="errors.name = ''"
          />
          <p id="error-name" role="alert" class="field-error">
            {{ errors.name }}
          </p>
        </div>

        <div class="dates grid grid-cols-2 gap-4">
          <div>
            <label for="birth-date" class="field-title">Fecha</label>
            <div class="picker-field">
              <input
                id="birth-date"
                :value="form.date"
                :aria-invalid="Boolean(errors.date)"
                :aria-describedby="errors.date ? 'error-date' : undefined"
                class="field"
                required
                type="text"
                inputmode="numeric"
                autocomplete="bday"
                placeholder="DD/MM/AAAA"
                @input="editEntry('date', $event)"
                @blur="finishEntry('date')"
              />
              <BirthPicker field="date" :value="form.date" @choose="chooseEntry('date', $event)" />
            </div>
            <p id="error-date" role="alert" class="field-error">
              {{ errors.date }}
            </p>
          </div>
          <div>
            <label for="birth-time" class="field-title">Hora (24h)</label>
            <div class="picker-field">
              <input
                id="birth-time"
                :value="form.time"
                :aria-invalid="Boolean(errors.time)"
                :aria-describedby="errors.time ? 'error-time' : undefined"
                class="field"
                required
                type="text"
                inputmode="numeric"
                placeholder="HH:MM"
                @input="editEntry('time', $event)"
                @blur="finishEntry('time')"
              />
              <BirthPicker field="time" :value="form.time" @choose="chooseEntry('time', $event)" />
            </div>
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
          <GlassSurface />
          {{ submitting ? 'Calculando…' : 'Calcular mi carta' }}
        </button>
      </div>
    </form>
  </section>
</template>
