/** Convert an unambiguous Spanish date to the ISO date expected by the calculator. */
export function parseBirthDate(value: string) {
  const input = value.trim()
  const parts =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(input)
  // Browsers can autofill a birthday as an ISO date.
  const iso = parts
    ? `${parts[3]}-${parts[2]!.padStart(2, '0')}-${parts[1]!.padStart(2, '0')}`
    : /^\d{4}-\d{2}-\d{2}$/.test(input)
      ? input
      : null
  if (!iso) return null
  const date = new Date(`${iso}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null
}

export function parseBirthTime(value: string) {
  const input = value.trim()
  const parts = /^(\d{1,2}):(\d{2})$/.exec(input) ?? /^(\d{2})(\d{2})$/.exec(input)
  if (!parts) return null

  const [, hours, minutes] = parts
  if (Number(hours) > 23 || Number(minutes) > 59) return null

  return `${hours!.padStart(2, '0')}:${minutes}`
}

export function formatBirthDate(iso: string) {
  return iso.split('-').reverse().join('/')
}
