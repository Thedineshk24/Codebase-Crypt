import { classifyFile, computeHauntingGrade, normalize, scoreFile } from '@/lib/scoring'
import type { CryptData, CryptNode, HauntingGrade, HauntingType, Seance, SeanceFrame } from '@/types'

const DAY = 24 * 60 * 60 * 1000

/** Sample points, oldest first. Last entry is today. */
export const SEANCE_DAYS_AGO = [84, 70, 56, 42, 28, 14, 7, 0] as const

const FRAME_LABEL: Record<number, string> = {
  84: '12 weeks ago',
  70: '10 weeks ago',
  56: '8 weeks ago',
  42: '6 weeks ago',
  28: '4 weeks ago',
  14: '2 weeks ago',
  7: '1 week ago',
  0: 'Today',
}

export interface SeanceInsight {
  firstHaunted: string
  peakScore: number
  peakLabel: string
  /** Present score minus the first sample. Positive means the file got riskier. */
  delta: number
  frameScore: number
  frameLabel: string
  onToday: boolean
}

export interface WorsenedHaunting {
  id: string
  path: string
  delta: number
}

interface CommitFile {
  id: string
  path: string
  sizeBytes: number
  todoCount: number
  inboundRefs: number
  ghostEligible: boolean
  commitDates: number[]
  presentScore: number
  presentType: HauntingType
}

export function unavailableSeance(note: string): Seance {
  return { kind: 'unavailable', frames: [], note }
}

/** Commits at or before `asOf`, counted inside the prior 90 days. */
export function rewindFile(dates: number[], asOf: number): { commits90d: number; daysSinceLastEdit: number } {
  let commits90d = 0
  let latest = -Infinity
  const start = asOf - 90 * DAY
  for (const d of dates) {
    if (d > asOf) continue
    if (d > latest) latest = d
    if (d >= start) commits90d += 1
  }
  const daysSinceLastEdit =
    latest === -Infinity ? 365 : Math.max(0, Math.floor((asOf - latest) / DAY))
  return { commits90d, daysSinceLastEdit }
}

/**
 * Replay commit heat. Size, TODOs, and imports stay at today — only churn and age move.
 * The last frame copies the Summon so "Today" matches the Crypt exactly.
 */
export function buildCommitSeance(
  files: CommitFile[],
  presentGrade: HauntingGrade,
  now = Date.now(),
): Seance {
  if (files.length === 0) {
    return unavailableSeance('Séance needs files to replay.')
  }
  const dated = files.some((f) => f.commitDates.length > 0)
  if (!dated) {
    return unavailableSeance('No per-file commit dates in this Summon, so Séance stays off.')
  }

  const sizeNorms = normalize(files.map((f) => f.sizeBytes))
  const frames: SeanceFrame[] = SEANCE_DAYS_AGO.map((daysAgo) => {
    if (daysAgo === 0) {
      const nodes: SeanceFrame['nodes'] = {}
      for (const f of files) {
        nodes[f.id] = { score: f.presentScore, type: f.presentType }
      }
      return { daysAgo, label: FRAME_LABEL[0], hauntingGrade: presentGrade, nodes }
    }

    const asOf = now - daysAgo * DAY
    const rewound = files.map((f) => rewindFile(f.commitDates, asOf))
    const churnNorms = normalize(rewound.map((r) => r.commits90d))
    const ageNorms = normalize(rewound.map((r) => r.daysSinceLastEdit))
    const nodes: SeanceFrame['nodes'] = {}
    const typed: CryptNode[] = []

    files.forEach((f, i) => {
      const churnNorm = churnNorms[i]
      const ageNorm = ageNorms[i]
      const sizeNorm = sizeNorms[i]
      const { commits90d, daysSinceLastEdit } = rewound[i]
      const score = scoreFile({ churnNorm, ageNorm, sizeNorm, todoCount: f.todoCount })
      const type = classifyFile({
        score,
        churnNorm,
        ageNorm,
        commits90d,
        todoCount: f.todoCount,
        path: f.path,
        inboundRefs: f.inboundRefs,
        ghostEligible: f.ghostEligible,
      })
      nodes[f.id] = { score, type, commits90d, daysSinceLastEdit }
      typed.push({
        id: f.id,
        path: f.path,
        metrics: { path: f.path, sizeBytes: f.sizeBytes, commits90d, daysSinceLastEdit },
        score,
        type,
        reasons: [],
        directory: '.',
      })
    })

    return {
      daysAgo,
      label: FRAME_LABEL[daysAgo] ?? `${daysAgo}d ago`,
      hauntingGrade: computeHauntingGrade(typed),
      nodes,
    }
  })

  return {
    kind: 'commits',
    frames,
    note: 'Commit heat over 12 weeks, from the latest commits on each file. Size and imports stay as of today.',
  }
}

const RELIC_PATH = 'src/checkout.ts'
const RELIC_SCORES = [18, 28, 40, 55, 68, 78, 86, 92]
const RELIC_TYPES: HauntingType[] = [
  'healthy',
  'healthy',
  'tombstone',
  'tombstone',
  'cursed-relic',
  'cursed-relic',
  'cursed-relic',
  'cursed-relic',
]

/**
 * Scripted arc for the haunted-checkout fixture: quiet crypt → checkout.ts ignites.
 * Labeled as a story so it is never mistaken for git history.
 */
export function storySeance(nodes: CryptNode[]): Seance {
  const tombs = nodes
    .filter((n) => n.type === 'tombstone')
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))

  const frames: SeanceFrame[] = SEANCE_DAYS_AGO.map((daysAgo, i) => {
    const last = i === SEANCE_DAYS_AGO.length - 1
    const tombsLit = last ? tombs.length : Math.round((i / (SEANCE_DAYS_AGO.length - 1)) * tombs.length)
    const lit = new Set(tombs.slice(0, tombsLit).map((t) => t.id))
    const states: SeanceFrame['nodes'] = {}

    for (const n of nodes) {
      if (last) {
        states[n.id] = { score: n.score, type: n.type }
        continue
      }
      if (n.path === RELIC_PATH) {
        states[n.id] = { score: RELIC_SCORES[i], type: RELIC_TYPES[i] }
      } else if (n.type === 'ghost') {
        states[n.id] = { score: n.score, type: 'ghost' }
      } else if (n.type === 'tombstone') {
        states[n.id] = lit.has(n.id)
          ? { score: n.score, type: 'tombstone' }
          : { score: Math.max(8, n.score - 25), type: 'healthy' }
      } else {
        states[n.id] = { score: n.score, type: n.type }
      }
    }

    const projected = nodes.map((n) => ({ ...n, score: states[n.id].score, type: states[n.id].type }))
    return {
      daysAgo,
      label: FRAME_LABEL[daysAgo] ?? `${daysAgo}d ago`,
      hauntingGrade: last ? computeHauntingGrade(nodes) : computeHauntingGrade(projected),
      nodes: states,
    }
  })

  return {
    kind: 'story',
    frames,
    note: 'Story séance — a scripted 12-week arc for this fixture, not live git history.',
  }
}

/** Swap scores and types for a past frame. Today returns the original Crypt. */
export function projectSeance(data: CryptData, frameIndex: number): CryptData {
  const frames = data.seance?.frames
  if (!frames || frames.length === 0) return data
  const frame = frames[Math.max(0, Math.min(frameIndex, frames.length - 1))]
  if (!frame || frame.daysAgo === 0) return data

  return {
    ...data,
    hauntingGrade: frame.hauntingGrade,
    nodes: data.nodes.map((n) => {
      const s = frame.nodes[n.id]
      if (!s) return n
      return {
        ...n,
        score: s.score,
        type: s.type,
        reasons: [`${s.type === 'healthy' ? 'Not a Haunting' : 'Haunting'} at this sample — score ${s.score}`],
        metrics: {
          ...n.metrics,
          commits90d: s.commits90d ?? n.metrics.commits90d,
          daysSinceLastEdit: s.daysSinceLastEdit ?? n.metrics.daysSinceLastEdit,
        },
      }
    }),
  }
}

export function seanceInsight(
  seance: Seance | undefined,
  nodeId: string,
  present: { score: number; type: HauntingType },
  frameIndex: number,
): SeanceInsight | null {
  if (!seance || seance.kind === 'unavailable' || seance.frames.length === 0) return null
  const frames = seance.frames
  const frame = frames[Math.max(0, Math.min(frameIndex, frames.length - 1))]
  const series = frames.map((f) => {
    const s = f.nodes[nodeId]
    return {
      label: f.label,
      score: f.daysAgo === 0 ? present.score : (s?.score ?? present.score),
      type: (f.daysAgo === 0 ? present.type : s?.type ?? present.type) as HauntingType,
    }
  })
  const firstHaunt = series.findIndex((s) => s.type !== 'healthy')
  const firstHaunted =
    firstHaunt < 0
      ? 'Not a Haunting in this séance'
      : firstHaunt === 0
        ? 'Already a Haunting at the first sample'
        : series[firstHaunt].label
  let peakScore = series[0].score
  let peakLabel = series[0].label
  for (const s of series) {
    if (s.score > peakScore) {
      peakScore = s.score
      peakLabel = s.label
    }
  }
  const shown = series[Math.max(0, Math.min(frameIndex, series.length - 1))]
  return {
    firstHaunted,
    peakScore,
    peakLabel,
    delta: present.score - series[0].score,
    frameScore: shown.score,
    frameLabel: shown.label,
    onToday: frame?.daysAgo === 0,
  }
}

/** Largest score rise that is still a Haunting today. */
export function mostWorsened(seance: Seance | undefined, nodes: CryptNode[]): WorsenedHaunting | null {
  if (!seance || seance.kind === 'unavailable' || seance.frames.length < 2) return null
  const first = seance.frames[0]
  let best: WorsenedHaunting | null = null
  for (const n of nodes) {
    if (n.type === 'healthy') continue
    const start = first.nodes[n.id]?.score ?? n.score
    const delta = n.score - start
    if (delta < 8) continue
    if (!best || delta > best.delta) best = { id: n.id, path: n.path, delta }
  }
  return best
}
