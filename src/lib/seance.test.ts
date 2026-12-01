import { describe, expect, it } from 'vitest'
import haunted from '../../fixtures/codebase-crypt-haunted-checkout.json'
import {
  buildCommitSeance,
  mostWorsened,
  projectSeance,
  rewindFile,
  seanceInsight,
  storySeance,
} from './seance'
import type { CryptData, CryptNode, HauntingType } from '@/types'

const DAY = 24 * 60 * 60 * 1000
const nodes = haunted.nodes as CryptNode[]

describe('rewindFile', () => {
  const now = Date.UTC(2026, 0, 1)

  it('counts only commits inside the 90 days before asOf', () => {
    const dates = [now - 10 * DAY, now - 100 * DAY, now - 200 * DAY]
    expect(rewindFile(dates, now)).toEqual({ commits90d: 1, daysSinceLastEdit: 10 })
    expect(rewindFile(dates, now - 50 * DAY).commits90d).toBe(1)
    expect(rewindFile(dates, now - 150 * DAY).commits90d).toBe(1)
    expect(rewindFile([], now).daysSinceLastEdit).toBe(365)
  })
})

describe('storySeance', () => {
  const seance = storySeance(nodes)

  it('ends on the fixture and starts quieter', () => {
    expect(seance.kind).toBe('story')
    expect(seance.frames).toHaveLength(8)
    expect(seance.frames[0].hauntingGrade).not.toBe('haunted')
    expect(seance.frames.at(-1)?.hauntingGrade).toBe('haunted')
    const checkout = nodes.find((n) => n.path === 'src/checkout.ts')!
    const last = seance.frames.at(-1)!.nodes[checkout.id]
    expect(last).toEqual({ score: checkout.score, type: checkout.type })
    const first = seance.frames[0].nodes[checkout.id]
    expect(first.type).toBe('healthy')
    expect(first.score).toBeLessThan(checkout.score)
  })

  it('keeps ghosts lit the whole arc', () => {
    const ghost = nodes.find((n) => n.type === 'ghost')!
    for (const frame of seance.frames) {
      expect(frame.nodes[ghost.id].type).toBe('ghost')
    }
  })
})

describe('buildCommitSeance', () => {
  const now = Date.UTC(2026, 5, 1)
  const base = {
    sizeBytes: 1000,
    todoCount: 0,
    ghostEligible: true,
  }

  it('does not invent a séance without dates', () => {
    const seance = buildCommitSeance(
      [
        {
          ...base,
          id: 'a',
          path: 'src/a.ts',
          inboundRefs: 0,
          commitDates: [],
          presentScore: 10,
          presentType: 'healthy',
        },
      ],
      'sanctified',
      now,
    )
    expect(seance.kind).toBe('unavailable')
    expect(seance.frames).toHaveLength(0)
  })

  it('cools a file whose commits are all recent', () => {
    const hotDates = [now - 2 * DAY, now - 5 * DAY, now - 9 * DAY]
    const seance = buildCommitSeance(
      [
        {
          ...base,
          id: 'hot',
          path: 'src/hot.ts',
          inboundRefs: 3,
          commitDates: hotDates,
          presentScore: 80,
          presentType: 'cursed-relic',
        },
        {
          ...base,
          id: 'quiet',
          path: 'src/quiet.ts',
          inboundRefs: 1,
          commitDates: [now - 200 * DAY],
          presentScore: 20,
          presentType: 'healthy',
        },
      ],
      'restless',
      now,
    )
    expect(seance.kind).toBe('commits')
    const early = seance.frames[0].nodes.hot
    const today = seance.frames.at(-1)!.nodes.hot
    expect(early.commits90d).toBe(0)
    expect(early.score).toBeLessThan(today.score)
    expect(today).toMatchObject({ score: 80, type: 'cursed-relic' })
  })

  it('never marks an imported file as a Ghost', () => {
    const seance = buildCommitSeance(
      [
        {
          ...base,
          id: 'used',
          path: 'src/used.ts',
          inboundRefs: 4,
          ghostEligible: true,
          commitDates: [now - 400 * DAY],
          presentScore: 30,
          presentType: 'tombstone',
        },
        {
          ...base,
          id: 'other',
          path: 'src/other.ts',
          inboundRefs: 0,
          ghostEligible: false,
          commitDates: [now - 1 * DAY],
          presentScore: 10,
          presentType: 'healthy',
        },
      ],
      'restless',
      now,
    )
    for (const frame of seance.frames) {
      expect(frame.nodes.used.type).not.toBe('ghost')
    }
  })
})

describe('projectSeance and insight', () => {
  const seance = storySeance(nodes)
  const data = {
    owner: 'codebase-crypt',
    repo: 'haunted-checkout',
    nodes,
    hauntingGrade: 'haunted',
    truncated: false,
    analyzedAt: 0,
    ghostDetection: { status: 'full', scannedFiles: nodes.length },
    seance,
  } as CryptData

  it('returns the live crypt on today and a past grade earlier', () => {
    expect(projectSeance(data, seance.frames.length - 1)).toBe(data)
    const past = projectSeance(data, 0)
    expect(past.hauntingGrade).toBe(seance.frames[0].hauntingGrade)
    const checkout = nodes.find((n) => n.path === 'src/checkout.ts')!
    const viewed = past.nodes.find((n) => n.id === checkout.id)!
    expect(viewed.type).toBe('healthy')
    expect(viewed.score).toBeLessThan(checkout.score)
  })

  it('names when checkout.ts became a Haunting and how much it rose', () => {
    const checkout = nodes.find((n) => n.path === 'src/checkout.ts')!
    const insight = seanceInsight(seance, checkout.id, { score: checkout.score, type: checkout.type }, 0)
    expect(insight?.firstHaunted).not.toBe('Already a Haunting at the first sample')
    expect(insight?.delta).toBeGreaterThan(8)
    expect(insight?.onToday).toBe(false)
    const today = seanceInsight(
      seance,
      checkout.id,
      { score: checkout.score, type: checkout.type as HauntingType },
      seance.frames.length - 1,
    )
    expect(today?.onToday).toBe(true)
    expect(mostWorsened(seance, nodes)?.path).toBe('src/checkout.ts')
  })
})
