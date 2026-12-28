export const designs = [
  ['horizon', 'Horizonte'],
  ['horizon-panel', 'Horizonte archivo'],
  ['horizon-previous', 'Horizonte anterior'],
  ['horizon-galaxy', 'Horizonte Vía Láctea'],
] as const

export type Design = (typeof designs)[number][0]

export function restoreDesign(saved: string | null): Design {
  if (saved === 'galaxy') return 'horizon-galaxy'
  return designs.find(([id]) => id === saved)?.[0] ?? designs[0][0]
}
