import { describe, expect, it } from 'vitest'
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
