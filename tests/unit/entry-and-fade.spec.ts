import { describe, expect, it } from 'vitest'
import { formatEntry, entryError } from '~/utils/birth-entry'
import { fadeModes, trainBrightness } from '~/utils/meteor'
import { birthInputSchema } from '../../shared/validation/birth'

describe('birth entry', () => {
  it('handles numeric entry, abbreviated parts and autofill', () => {
    expect(formatEntry('date', '29022000')).toBe('29/02/2000')
    expect(formatEntry('date', '1/3/1990')).toBe('01/03/1990')
    expect(formatEntry('date', '2000-02-29')).toBe('29/02/2000')
    expect(formatEntry('time', '9:03')).toBe('09:03')
    expect(formatEntry('time', '2359')).toBe('23:59')
    expect(formatEntry('time', '09:00 PM')).toBeNull()
    expect(formatEntry('time', '23456')).toBeNull()
    expect(formatEntry('date', '1/03/1990', true)).toBe('1/03/1990')
  })
  it('flags impossible parts immediately and incomplete fields on blur', () => {
    expect(entryError('time', '24', false)).toBeTruthy()
    expect(entryError('time', '12:60', false)).toBeTruthy()
    expect(entryError('date', '29/02/1900', false)).toBeTruthy()
    expect(entryError('date', '29/02/2000', false)).toBe('')
    expect(entryError('date', '01/01/1899', false)).toBeTruthy()
    expect(entryError('date', '01/01/2999', false)).toBeTruthy()
    expect(entryError('date', '31/1', false)).toBe('')
    expect(entryError('date', '31/1', true)).toBeTruthy()
    expect(entryError('date', '31/13', false)).toBeTruthy()
  })
  it('rejects invalid calendar and clock values at the API boundary', () => {
    expect(birthInputSchema.shape.date.safeParse('1990-04-31').success).toBe(false)
    expect(birthInputSchema.shape.date.safeParse('2000-02-29').success).toBe(true)
    expect(birthInputSchema.shape.time.safeParse('24:00').success).toBe(false)
    expect(birthInputSchema.shape.time.safeParse('00:00').success).toBe(true)
  })
})

describe('meteor train', () => {
  it('preserves the original exponential fade and halves linear brightness halfway', () => {
    expect(trainBrightness('original', 285, 0.5, 0)).toBeCloseTo(Math.exp(-1))
    expect(trainBrightness('linear', 627.5, 0.5, 427.5)).toBeCloseTo(
      trainBrightness('linear', 200, 0.5, 0) / 2,
    )
  })
  it('sweeps the trail in the selected direction and finishes in all modes', () => {
    expect(trainBrightness('headFirst', 500, 0.8, 427.5)).toBeLessThan(
      trainBrightness('headFirst', 800, 0.2, 427.5),
    )
    expect(trainBrightness('tailFirst', 500, 0.8, 427.5)).toBeGreaterThan(
      trainBrightness('tailFirst', 800, 0.2, 427.5),
    )
    expect(trainBrightness('endsFirst', 650, 0.5, 427.5)).toBeGreaterThan(
      trainBrightness('endsFirst', 500, 0.9, 427.5),
    )
    for (const mode of fadeModes) expect(trainBrightness(mode, 1500, 0.6, 1000)).toBeLessThan(0.01)
  })
})
