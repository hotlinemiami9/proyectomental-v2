import { z } from 'zod'

export const skyModes = ['original', 'natural', 'atmospheric', 'night', 'intense'] as const
export type SkyMode = (typeof skyModes)[number]

const percent = z.number().int().min(0).max(100)
const skySchema = z.object({
  mode: z.enum(skyModes),
  intensity: percent,
  speed: z.number().int().min(25).max(200),
  amount: percent,
  glow: z.number().int().min(0).max(200),
})
export type SkySettings = z.infer<typeof skySchema>

const presets: Record<SkyMode, Omit<SkySettings, 'mode'>> = {
  original: { intensity: 45, speed: 88, amount: 100, glow: 55 },
  natural: { intensity: 60, speed: 96, amount: 72, glow: 65 },
  atmospheric: { intensity: 100, speed: 100, amount: 100, glow: 100 },
  night: { intensity: 86, speed: 90, amount: 78, glow: 75 },
  intense: { intensity: 100, speed: 112, amount: 100, glow: 95 },
}

export function skyPreset(mode: SkyMode): SkySettings {
  return { mode, ...presets[mode] }
}

export function restoreSky(saved: string | null): SkySettings {
  if (saved) {
    try {
      return skySchema.parse(JSON.parse(saved))
    } catch {
      // Ignore corrupt or outdated preferences.
    }
  }
  return skyPreset('atmospheric')
}
