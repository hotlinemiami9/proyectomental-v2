import { describe, expect, it } from 'vitest'
import { formatBirthDate, parseBirthDate, parseBirthTime } from '../../shared/utils/birth-formats'

describe('birth input formats', () => {
  it('converts Spanish dates and numeric keyboard entry to ISO', () => {
    expect(parseBirthDate('5/2/1990')).toBe('1990-02-05')
    expect(parseBirthDate('05021990')).toBe('1990-02-05')
    expect(formatBirthDate('1990-02-05')).toBe('05/02/1990')
    expect(parseBirthDate('1990-02-05')).toBe('1990-02-05')
  })

  it('rejects dates that roll over into another month', () => {
    expect(parseBirthDate('31/04/1990')).toBeNull()
    expect(parseBirthDate('29/02/1900')).toBeNull()
    expect(parseBirthDate('29/02/2000')).toBe('2000-02-29')
  })

  it('accepts 24-hour times and rejects values outside the range', () => {
    expect(parseBirthTime('0015')).toBe('00:15')
    expect(parseBirthTime('9:30')).toBe('09:30')
    expect(parseBirthTime('23:59')).toBe('23:59')
    expect(parseBirthTime('24:00')).toBeNull()
    expect(parseBirthTime('12:60')).toBeNull()
    expect(parseBirthTime('2:30 PM')).toBeNull()
  })
})
