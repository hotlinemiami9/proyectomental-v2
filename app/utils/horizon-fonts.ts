export const horizonFonts = [
  { id: 'manrope', label: 'Manrope', family: 'var(--font-sans)', headingWeight: 630 },
  { id: 'inter', label: 'Inter', family: "'Inter Variable', sans-serif", headingWeight: 600 },
  { id: 'system', label: 'Sistema', family: 'system-ui, sans-serif', headingWeight: 600 },
  {
    id: 'source-serif',
    label: 'Source Serif 4',
    family: "'Source Serif 4 Variable', Georgia, serif",
    headingWeight: 500,
  },
  { id: 'georgia', label: 'Georgia', family: 'Georgia, serif', headingWeight: 400 },
  { id: 'fraunces', label: 'Fraunces', family: 'var(--font-serif)', headingWeight: 420 },
]

export function getHorizonFont(id: string | null) {
  return horizonFonts.find((font) => font.id === id) ?? horizonFonts[0]!
}
