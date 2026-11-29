import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { countByType, matchNodes, type EntityFilter } from './filter'
import type { CryptNode, HauntingType } from '@/types'

const TYPES: HauntingType[] = ['ghost', 'cursed-relic', 'tombstone', 'healthy']

function node(id: string, path: string, type: HauntingType): CryptNode {
  return {
    id,
    path,
    type,
    score: 0,
    reasons: [],
    directory: '',
    metrics: { path, sizeBytes: 0, commits90d: 0, daysSinceLastEdit: 0 },
  }
}

const sample = [
  node('1', 'src/App.tsx', 'ghost'),
  node('2', 'src/utils/Legacy.ts', 'cursed-relic'),
  node('3', 'old/dead.js', 'tombstone'),
  node('4', 'src/ok.ts', 'healthy'),
]

describe('countByType', () => {
  it('counts each type', () => {
    expect(countByType(sample)).toEqual({ ghost: 1, 'cursed-relic': 1, tombstone: 1, healthy: 1 })
  })
  it('returns zeros for empty input', () => {
    expect(countByType([])).toEqual({ ghost: 0, 'cursed-relic': 0, tombstone: 0, healthy: 0 })
  })
})

describe('matchNodes', () => {
  it('returns null for all + blank query', () => {
    expect(matchNodes(sample, 'all', '')).toBeNull()
    expect(matchNodes(sample, 'all', '   ')).toBeNull()
  })
  it('filters by type', () => {
    expect(matchNodes(sample, 'ghost', '')).toEqual(new Set(['1']))
  })
  it('matches query case-insensitively on path', () => {
    expect(matchNodes(sample, 'all', 'LEGACY')).toEqual(new Set(['2']))
  })
  it('combines type and query', () => {
    expect(matchNodes(sample, 'ghost', 'legacy')).toEqual(new Set())
    expect(matchNodes(sample, 'tombstone', 'old/')).toEqual(new Set(['3']))
  })
})

const nodesArb = fc
  .array(
    fc.record({
      path: fc.string({ maxLength: 12 }),
      type: fc.constantFrom(...TYPES),
    }),
    { maxLength: 40 },
  )
  .map((xs) => xs.map((x, i) => node(String(i), x.path, x.type)))
const filterArb = fc.constantFrom<EntityFilter>('all', 'ghost', 'cursed-relic', 'tombstone')

describe('matchNodes properties', () => {
  it('result is a subset of input ids', () => {
    fc.assert(
      fc.property(nodesArb, filterArb, fc.string({ maxLength: 5 }), (nodes, f, q) => {
        const res = matchNodes(nodes, f, q)
        if (res === null) return true
        const ids = new Set(nodes.map((n) => n.id))
        return [...res].every((id) => ids.has(id))
      }),
    )
  })

  it('all + blank query yields null', () => {
    fc.assert(
      fc.property(nodesArb, fc.constantFrom('', ' ', '  \t'), (nodes, q) => {
        expect(matchNodes(nodes, 'all', q)).toBeNull()
      }),
    )
  })

  it('every returned node satisfies both predicates', () => {
    fc.assert(
      fc.property(nodesArb, filterArb, fc.string({ maxLength: 3 }), (nodes, f, q) => {
        const res = matchNodes(nodes, f, q)
        if (res === null) return true
        const needle = q.trim().toLowerCase()
        return nodes
          .filter((n) => res.has(n.id))
          .every((n) => (f === 'all' || n.type === f) && n.path.toLowerCase().includes(needle))
      }),
    )
  })

  it('per-type results are disjoint and union equals non-healthy nodes for empty query', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const sets = (['ghost', 'cursed-relic', 'tombstone'] as const).map((f) => matchNodes(nodes, f, '')!)
        const total = sets.reduce((s, x) => s + x.size, 0)
        const union = new Set(sets.flatMap((s) => [...s]))
        const nonHealthy = new Set(nodes.filter((n) => n.type !== 'healthy').map((n) => n.id))
        expect(union.size).toBe(total)
        expect(union).toEqual(nonHealthy)
      }),
    )
  })
})
