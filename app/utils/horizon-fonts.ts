export const horizonFonts = [
  { id: 'manrope', label: 'Manrope', family: 'var(--font-sans)', headingWeight: 630 },
  { id: 'inter', label: 'Inter', family: "'Inter Variable', sans-serif", headingWeight: 600 },
  { id: 'dm-sans', label: 'DM Sans', family: "'DM Sans Variable', sans-serif", headingWeight: 600 },
  { id: 'geist', label: 'Geist', family: "'Geist Variable', sans-serif", headingWeight: 600 },
  {
    id: 'ibm-plex',
    label: 'IBM Plex Sans',
    family: "'IBM Plex Sans Variable', sans-serif",
    headingWeight: 550,
  },
  {
    id: 'atkinson',
    label: 'Atkinson',
    family: "'Atkinson Hyperlegible Next Variable', sans-serif",
    headingWeight: 600,
  },
  { id: 'system', label: 'Sistema', family: 'system-ui, sans-serif', headingWeight: 600 },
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
  {
    id: 'cormorant',
    label: 'Cormorant',
    family: "'Cormorant Garamond Variable', Georgia, serif",
    headingWeight: 600,
  },
  { id: 'georgia', label: 'Georgia', family: 'Georgia, serif', headingWeight: 400 },
  { id: 'fraunces', label: 'Fraunces', family: 'var(--font-serif)', headingWeight: 420 },
]

export function getHorizonFont(id: string | null) {
  return horizonFonts.find((font) => font.id === id) ?? horizonFonts[0]!
}
