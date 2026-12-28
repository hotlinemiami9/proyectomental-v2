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
  {
    id: 'merriweather',
    label: 'Merriweather',
    family: "'Merriweather Variable', Georgia, serif",
    headingWeight: 480,
  },
  {
    id: 'alegreya',
    label: 'Alegreya',
    family: "'Alegreya Variable', Georgia, serif",
    headingWeight: 520,
  },
  {
    id: 'eb-garamond',
    label: 'EB Garamond',
    family: "'EB Garamond Variable', Georgia, serif",
    headingWeight: 540,
  },
  {
    id: 'petrona',
    label: 'Petrona',
    family: "'Petrona Variable', Georgia, serif",
    headingWeight: 520,
  },
] as const

export function getHorizonFont<T extends readonly [{ id: string }, ...{ id: string }[]]>(
  fonts: T,
  id: string | null,
): T[number] {
  return fonts.find((font) => font.id === id) ?? fonts[0]
}
