<script setup lang="ts">
import { parseBirthDate, parseBirthTime } from '~~/shared/utils/birth-formats'

const props = defineProps<{ field: 'date' | 'time'; value: string }>()
const emit = defineEmits<{ choose: [value: string] }>()
const open = ref(false)
const date = computed(() => props.field === 'date')
const title = computed(() => (date.value ? 'Elegir fecha' : 'Elegir hora'))
const panel = computed(() => ({ align: 'end' as const, sideOffset: 8, 'aria-label': title.value }))
const today = new Date()
const year = today.getUTCFullYear()
const parts = reactive({ day: 1, month: 1, year, hour: 0, minute: 0 })
const pad = (n: number) => String(n).padStart(2, '0')
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString('es', { month: 'long' }),
)
const currentYear = computed(() => parts.year === year)
const maxMonth = computed(() => (currentYear.value ? today.getUTCMonth() + 1 : 12))
const maxDay = computed(() =>
  currentYear.value && parts.month === maxMonth.value
    ? today.getUTCDate()
    : new Date(parts.year, parts.month, 0).getDate(),
)
type Part = keyof typeof parts
function column(key: Part, label: string, min: number, max: number) {
  return { key, label, min, max, values: Array.from({ length: max - min + 1 }, (_, i) => min + i) }
}
const columns = computed(() =>
  date.value
    ? [
        column('day', 'Día', 1, maxDay.value),
        column('month', 'Mes', 1, maxMonth.value),
        column('year', 'Año', 1900, year),
      ]
    : [column('hour', 'Horas', 0, 23), column('minute', 'Minutos', 0, 59)],
)
const columnsEl = useTemplateRef<HTMLElement>('columnsEl')
function center() {
  nextTick(() =>
    columnsEl.value?.querySelectorAll<HTMLElement>('[role=listbox]').forEach((list) => {
      const item = list.querySelector<HTMLElement>('[aria-selected=true]')
      if (item) list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2
    }),
  )
}
watch(open, (visible) => {
  if (!visible) return
  const iso = parseBirthDate(props.value)
  const time = parseBirthTime(props.value)
  const initial =
    iso && iso >= '1900-01-01' && iso <= today.toISOString().slice(0, 10)
      ? iso
      : today.toISOString().slice(0, 10)
  parts.year = Number(initial.slice(0, 4))
  parts.month = Number(initial.slice(5, 7))
  parts.day = Number(initial.slice(8))
  parts.hour = Number(time?.slice(0, 2) ?? 0)
  parts.minute = Number(time?.slice(3) ?? 0)
})
function pick(key: Part, n: number) {
  parts[key] = n
  parts.month = Math.min(parts.month, maxMonth.value)
  parts.day = Math.min(parts.day, maxDay.value)
}
let digits = ''
let lastKey = ''
let lastTime = 0
function navigate(event: KeyboardEvent, col: ReturnType<typeof column>) {
  let n = parts[col.key]
  switch (event.key) {
    case 'ArrowDown':
      n++
      break
    case 'ArrowUp':
      n--
      break
    case 'Home':
      n = col.min
      break
    case 'End':
      n = col.max
      break
    case 'Enter':
      confirmChoice()
      break
    default:
      if (!/^\d$/.test(event.key)) return
      if (
        lastKey !== col.key ||
        event.timeStamp - lastTime > 1200 ||
        digits.length === String(col.max).length
      )
        digits = ''
      digits += event.key
      lastKey = col.key
      lastTime = event.timeStamp
      n = Number(digits)
      if (n < col.min || n > col.max) return
  }
  event.preventDefault()
  if (event.key !== 'Enter') {
    pick(col.key, Math.max(col.min, Math.min(n, col.max)))
    const list = event.currentTarget as HTMLElement
    nextTick(() => list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }))
  }
}
function confirmChoice() {
  emit(
    'choose',
    date.value
      ? [pad(parts.day), pad(parts.month), parts.year].join('/')
      : [pad(parts.hour), pad(parts.minute)].join(':'),
  )
  open.value = false
}
</script>
<template>
  <UPopover v-model:open="open" :content="panel" :ui="{ content: 'birth-picker ring-0' }">
    <button class="picker-trigger" type="button" :aria-label="title" :title="title">
      <UIcon :name="date ? 'i-lucide-calendar-days' : 'i-lucide-clock'" />
    </button>
    <template #content>
      <div
        ref="columnsEl"
        class="picker-columns"
        :class="{ 'picker-date': date }"
        @vue:mounted="center"
      >
        <div v-for="col in columns" :key="col.key">
          <div class="picker-label">{{ col.label }}</div>
          <UScrollArea
            :shadow="{ size: 14 }"
            role="listbox"
            tabindex="0"
            :aria-label="col.label"
            :aria-activedescendant="'pick-' + col.key + parts[col.key]"
            @keydown="navigate($event, col)"
          >
            <div
              v-for="n in col.values"
              :id="'pick-' + col.key + n"
              :key="n"
              role="option"
              :aria-selected="n === parts[col.key]"
              @click="pick(col.key, n)"
            >
              {{ col.key === 'month' ? months[n - 1] : pad(n) }}
            </div>
          </UScrollArea>
        </div>
      </div>
      <div class="picker-actions">
        <button type="button" @click="open = false">Cancelar</button>
        <button type="button" @click="confirmChoice">Aceptar</button>
      </div>
    </template>
  </UPopover>
</template>
