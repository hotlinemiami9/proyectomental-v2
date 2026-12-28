export const horizonHeadingFonts = [
  {
    id: 'source-serif',
    label: 'Source Serif 4',
    family: "'Source Serif 4 Variable', Georgia, serif",
    headingWeight: 500,
  },
  {
    id: 'literata',
    label: 'Literata',
    family: "'Literata Variable', Georgia, serif",
    headingWeight: 500,
  },
  { id: 'fraunces', label: 'Fraunces', family: 'var(--font-serif)', headingWeight: 420 },
  {
    id: 'newsreader',
    label: 'Newsreader',
    family: "'Newsreader Variable', Georgia, serif",
    headingWeight: 500,
  },
  { id: 'lora', label: 'Lora', family: "'Lora Variable', Georgia, serif", headingWeight: 500 },
  {
    id: 'crimson-pro',
    label: 'Crimson Pro',
    family: "'Crimson Pro Variable', Georgia, serif",
    headingWeight: 500,
  },
] as const

export const horizonBodyFonts = [
  {
    id: 'atkinson',
    label: 'Atkinson',
    family: "'Atkinson Hyperlegible Next Variable', sans-serif",
  },
  { id: 'system', label: 'Sistema', family: 'system-ui, sans-serif' },
  { id: 'geist', label: 'Geist', family: "'Geist Variable', sans-serif" },
  { id: 'inter', label: 'Inter', family: "'Inter Variable', sans-serif" },
  { id: 'dm-sans', label: 'DM Sans', family: "'DM Sans Variable', sans-serif" },
  { id: 'figtree', label: 'Figtree', family: "'Figtree Variable', sans-serif" },
  { id: 'public-sans', label: 'Public Sans', family: "'Public Sans Variable', sans-serif" },
  { id: 'lexend', label: 'Lexend', family: "'Lexend Variable', sans-serif" },
] as const

export function getHorizonFont<T extends readonly [{ id: string }, ...{ id: string }[]]>(
  fonts: T,
  id: string | null,
): T[number] {
  return fonts.find((font) => font.id === id) ?? fonts[0]
}
