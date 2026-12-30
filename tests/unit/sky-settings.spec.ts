import { describe, expect, it } from 'vitest'
import { expose, scintillation, wavePhase } from '../../app/utils/star-sky'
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
  it('brightens and dims linearly without pauses at either end', () => {
    const levels = Array.from({ length: 9 }, (_, i) => scintillation(0, i / 2))
    expect(levels).toEqual([0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0])
  })
  it('moves curved peaks rightwards at a quarter wavelength per second', () => {
    for (const y of [0, 110, 330, 600]) {
      const start = scintillation(wavePhase(300, y), 0)
      expect(scintillation(wavePhase(405, y), 1)).toBeCloseTo(start)
      expect(scintillation(wavePhase(720, y), 0)).toBeCloseTo(start)
    }
    expect(wavePhase(0, 110)).not.toBeCloseTo(wavePhase(0, 330))
  })
  it('uses the same four-second period at every phase', () => {
    for (const phase of [0, 0.15, 0.4, 0.8]) {
      for (let i = 0; i < 240; i++) {
        const t = i / 60
        expect(scintillation(phase, t)).toBeCloseTo(scintillation(0, t + phase * 4))
        expect(scintillation(phase, t)).toBeCloseTo(scintillation(phase, t + 4))
      }
    }
  })
})
