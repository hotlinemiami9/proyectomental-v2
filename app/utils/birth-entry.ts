import { formatBirthDate, parseBirthDate, parseBirthTime } from '~~/shared/utils/birth-formats'

export type BirthField = 'date' | 'time'

// Accept compact numeric input, explicit separators and ISO birthday autofill.
export function formatEntry(field: BirthField, raw: string, editingMiddle = false): string | null {
  const date = field === 'date'
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatBirthDate(raw)
  const separator = date ? '/' : ':'
  const value = date ? raw.replace(/[.-]/g, '/') : raw
  if (date ? /[^\d/]/.test(value) : /[^\d:]/.test(value)) return null
  const parts = value.split(separator)
  const count = date ? 3 : 2
  if (parts.length > count) return null
  for (let i = 0; i < count - 1; i++) {
    const part = parts[i]
    if (part === undefined) break
    if (part.length > 2) {
      if (i !== parts.length - 1) return null
      parts[i] = part.slice(0, 2)
      parts.push(part.slice(2))
    } else if (!editingMiddle && part && i < parts.length - 1) {
      parts[i] = part.padStart(2, '0')
    }
  }
  if ((parts[count - 1]?.length ?? 0) > (date ? 4 : 2)) return null
  return parts.join(separator)
}

export function entryError(field: BirthField, value: string, complete: boolean) {
  if (!value) return complete ? (field === 'date' ? 'Escribe la fecha.' : 'Escribe la hora.') : ''
  if (field === 'time') {
    const [hour, minute] = value.split(':')
    if (Number(hour) > 23) return 'Hora de 00 a 23.'
    if (Number(minute) > 59) return 'Minutos: 00–59.'
    return complete && !parseBirthTime(value) ? 'Completa la hora.' : ''
  }
  const [day, month] = value.split('/')
  if (day?.length === 2 && (+day < 1 || +day > 31)) return 'Día de 01 a 31.'
  if (month?.length === 2 && (+month < 1 || +month > 12)) return 'Mes de 01 a 12.'
  if (value.length < 10 && !complete) return ''
  const date = parseBirthDate(value)
  if (!date) return value.split('/')[2]?.length === 4 ? 'Fecha no válida.' : 'Completa la fecha.'
  if (date < '1900-01-01') return 'Desde 1900.'
  if (date > new Date().toISOString().slice(0, 10)) return 'Fecha futura.'
  return ''
}
