import { describe, expect, it } from 'vitest'
import { expose, exposureGain, scintillation } from '../../app/utils/star-sky'
import { restoreSky, skyModes, skyPreset } from '../../app/utils/sky-settings'

describe('sky settings', () => {
  it.each(skyModes)('restores %s without modifying the preset', (mode) => {
    const settings = skyPreset(mode)
    const custom = { ...settings, speed: 126 }
    expect(restoreSky(JSON.stringify(custom))).toEqual(custom)
    expect(skyPreset(mode)).toEqual(settings)
  })
  it('discards invalid preferences', () => {
    for (const saved of [
      null,
      'invalid',
      '{}',
      JSON.stringify({ ...skyPreset('night'), speed: 0 }),
    ]) {
      expect(restoreSky(saved)).toEqual(skyPreset('atmospheric'))
    }
  })
})

describe('stellar exposure', () => {
  it('keeps sky pixels unchanged and lifts the core without clipping past white', () => {
    expect(expose(24, 24, 1.65)).toBe(24)
    expect(expose(80, 20, 1)).toBe(140)
    expect(expose(200, 20, 1)).toBe(255)
  })
  it('keeps the light moving at both ends of the brightness slider', () => {
    for (const glow of [0, 50, 100]) {
      expect(exposureGain(-1, glow)).toBeCloseTo(-0.62)
      expect(exposureGain(1, glow)).toBeCloseTo(glow / 100)
      expect(exposureGain(0.9, glow)).toBeLessThan(exposureGain(1, glow))
    }
  })
  it('has bounded, continuous cycles without clustered peaks or long gaps', () => {
    for (const seed of [0, 1.5, 3, 4.5, 6]) {
      const light = {
        x: 0,
        y: 0,
        contrast: 1,
        phase: 2 * seed,
        seed,
        frequency: 1.04 + seed * 0.035,
      }
      let previous = scintillation(light, 0)
      let last = 0
      for (let i = 1; i <= 1800; i++) {
        const t = i / 60
        const n = scintillation(light, t)
        if (previous < 0 && n >= 0) {
          if (last) {
            expect(t - last).toBeGreaterThan(0.6)
            expect(t - last).toBeLessThan(1.35)
          }
          last = t
        }
        previous = n
      }
      expect(last).toBeGreaterThan(28)
    }
  })
})
