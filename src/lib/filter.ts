import type { CryptNode, HauntingType } from '@/types'

export type EntityFilter = 'all' | 'ghost' | 'cursed-relic' | 'tombstone'

export function countByType(nodes: CryptNode[]): Record<HauntingType, number> {
  const counts: Record<HauntingType, number> = { ghost: 0, 'cursed-relic': 0, tombstone: 0, healthy: 0 }
  for (const n of nodes) counts[n.type]++
  return counts
}

/** Returns null when nothing should be dimmed (filter 'all' and blank query). */
export function matchNodes(nodes: CryptNode[], filter: EntityFilter, query: string): Set<string> | null {
  const q = query.trim().toLowerCase()
  if (filter === 'all' && q === '') return null
  const ids = new Set<string>()
  for (const n of nodes) {
    if (filter !== 'all' && n.type !== filter) continue
    if (q !== '' && !n.path.toLowerCase().includes(q)) continue
    ids.add(n.id)
  }
  return ids
}
