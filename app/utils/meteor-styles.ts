export const meteorStyles = ['classic', 'persistent', 'flare'] as const
export type MeteorStyle = (typeof meteorStyles)[number]

// Trail lifetime is expressed as a fraction of the flight time.
export const meteorProfiles = {
  classic: { speed: 1, lifetime: 0.55, decay: 6, radius: 9, width: 1, tint: '217,235,255' },
  persistent: {
    speed: 0.86,
    lifetime: 1.65,
    decay: 2.4,
    radius: 8,
    width: 0.85,
    tint: '195,232,226',
  },
  flare: { speed: 0.94, lifetime: 0.6, decay: 5.5, radius: 6, width: 1, tint: '224,237,255' },
} satisfies Record<MeteorStyle, object>

export function useMeteorStyle() {
  return useState<MeteorStyle>('meteor-style', () => 'classic')
}
