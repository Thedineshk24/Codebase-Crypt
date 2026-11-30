import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { layoutCrypt, locScale, CANVAS_WRAP } from './layout'
import type { CryptNode, CryptData, HauntingType } from '@/types'
import expressData from '../../fixtures/expressjs-express.json'
import fastapiData from '../../fixtures/fastapi-fastapi.json'
import reactData from '../../fixtures/facebook-react.json'

const TYPES: HauntingType[] = ['ghost', 'cursed-relic', 'tombstone', 'healthy']

const nodesArb: fc.Arbitrary<CryptNode[]> = fc
  .record({
    dirCount: fc.integer({ min: 1, max: 12 }),
    assignments: fc.array(
      fc.record({ dir: fc.nat(), type: fc.constantFrom(...TYPES), score: fc.integer({ min: 0, max: 100 }) }),
      { minLength: 1, maxLength: 150 },
    ),
  })
  .map(({ dirCount, assignments }) =>
    assignments.map((a, i) => {
      const directory = `dir${a.dir % dirCount}`
      const path = `${directory}/file${i}.ts`
      return {
        id: path,
        path,
        metrics: { path, sizeBytes: 100, commits90d: 1, daysSinceLastEdit: 1 },
        score: a.score,
        type: a.type,
        reasons: [],
        directory,
      } satisfies CryptNode
    }),
  )

const overlap = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

describe('layoutCrypt properties', () => {
  it('no two file boxes in a chamber overlap', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const { files } = layoutCrypt(nodes)
        const byChamber = new Map<string, typeof files>()
        for (const f of files) byChamber.set(f.chamberId, [...(byChamber.get(f.chamberId) ?? []), f])
        for (const list of byChamber.values())
          for (let i = 0; i < list.length; i++)
            for (let j = i + 1; j < list.length; j++) expect(overlap(list[i], list[j])).toBe(false)
      }),
    )
  })

  it('every file box lies inside its chamber', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const { chambers, files } = layoutCrypt(nodes)
        const map = new Map(chambers.map((c) => [c.id, c]))
        for (const f of files) {
          const c = map.get(f.chamberId)!
          expect(f.x).toBeGreaterThanOrEqual(0)
          expect(f.y).toBeGreaterThanOrEqual(0)
          expect(f.x + f.width).toBeLessThanOrEqual(c.width)
          expect(f.y + f.height).toBeLessThanOrEqual(c.height)
        }
      }),
    )
  })

  it('no two chambers overlap', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const { chambers } = layoutCrypt(nodes)
        for (let i = 0; i < chambers.length; i++)
          for (let j = i + 1; j < chambers.length; j++) expect(overlap(chambers[i], chambers[j])).toBe(false)
      }),
    )
  })

  it('chambers respect the wrap unless alone wider than it', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const { chambers } = layoutCrypt(nodes)
        for (const c of chambers) if (c.x + c.width > CANVAS_WRAP) expect(c.x).toBe(0)
      }),
    )
  })

  it('is deterministic under input shuffling', () => {
    fc.assert(
      fc.property(
        nodesArb.chain((nodes) =>
          fc.tuple(fc.constant(nodes), fc.array(fc.integer(), { minLength: nodes.length, maxLength: nodes.length })),
        ),
        ([nodes, keys]) => {
          const shuffled = nodes
            .map((n, i) => ({ n, k: keys[i] }))
            .sort((a, b) => a.k - b.k)
            .map((x) => x.n)
          expect(layoutCrypt(shuffled)).toEqual(layoutCrypt(nodes))
        },
      ),
    )
  })

  it('includes every input node exactly once', () => {
    fc.assert(
      fc.property(nodesArb, (nodes) => {
        const { files } = layoutCrypt(nodes)
        expect(files.map((f) => f.id).sort()).toEqual(nodes.map((n) => n.id).sort())
      }),
    )
  })
})

describe('locScale', () => {
  it('clamps between 1 and 1.6', () => {
    expect(locScale(undefined, 100)).toBe(1)
    expect(locScale(0, 100)).toBe(1)
    expect(locScale(50, 100)).toBe(1.3)
    expect(locScale(100, 100)).toBe(1.6)
    expect(locScale(500, 100)).toBe(1.6)
  })
})

describe('layoutCrypt on real fixtures', () => {
  const fixtures: [string, CryptData][] = [
    ['express', expressData as unknown as CryptData],
    ['fastapi', fastapiData as unknown as CryptData],
    ['react', reactData as unknown as CryptData],
  ]
  it.each(fixtures)('lays out %s', (_name, data) => {
    const { chambers, files } = layoutCrypt(data.nodes)
    expect(files).toHaveLength(data.nodes.length)
    expect(chambers.length).toBe(new Set(data.nodes.map((n) => n.directory)).size)
    for (let i = 0; i < chambers.length; i++)
      for (let j = i + 1; j < chambers.length; j++) expect(overlap(chambers[i], chambers[j])).toBe(false)
  })
})
