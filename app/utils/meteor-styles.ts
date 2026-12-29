export const meteorStyles = ['classic', 'swift', 'persistent', 'flare', 'fragments'] as const
export type MeteorStyle = (typeof meteorStyles)[number]

// Trail lifetime is expressed as a fraction of the flight time.
export const meteorProfiles = {
  classic: { speed: 1, lifetime: 0.55, decay: 6, radius: 9, width: 1, tint: '217,235,255' },
  swift: { speed: 1.75, lifetime: 0.32, decay: 10, radius: 6, width: 0.78, tint: '206,230,255' },
  persistent: {
    speed: 0.86,
    lifetime: 1.65,
    decay: 2.4,
    radius: 8,
    width: 0.85,
    tint: '195,232,226',
  },
  flare: { speed: 0.75, lifetime: 0.68, decay: 5, radius: 11, width: 1.22, tint: '255,234,201' },
  fragments: { speed: 0.7, lifetime: 0.52, decay: 6, radius: 9, width: 1.1, tint: '255,226,194' },
} satisfies Record<MeteorStyle, object>

export function useMeteorStyle() {
  return useState<MeteorStyle>('meteor-style', () => 'classic')
}
