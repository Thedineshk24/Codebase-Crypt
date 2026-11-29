import type { HauntingType, HauntingGrade, CryptNode } from '@/types'
import { ENTRYPOINT_REGEX, ghostExclusion } from './refs/exclusions'

export { ENTRYPOINT_REGEX }

/** Min-max normalization to [0, 1]. Zero-variance (or empty) input yields zeros. */
export function normalize(values: number[]): number[] {
  if (values.length === 0) return []
  let min = Infinity
  let max = -Infinity
  for (const v of values) {
    if (v < min) min = v
    if (v > max) max = v
  }
  if (max === min) return values.map(() => 0)
  return values.map(v => (v - min) / (max - min))
}

export function scoreFile(params: {
  churnNorm: number   // 0–1
  ageNorm: number     // 0–1
  sizeNorm: number    // 0–1
  todoCount: number   // integer >= 0
}): number {
  const todoBon = Math.min(params.todoCount * 4, 20)
  return Math.round(
    Math.min(100,
      Math.max(params.churnNorm, params.ageNorm) * 65 +
      params.sizeNorm * 35 +
      todoBon
    )
  )
}

/**
 * Pure classification. A Ghost needs all of: no inbound references, Ghost eligibility from
 * the reference scan, no commits in 90 days, and age in the oldest 30% (ADR 0001).
 * Missing reference data means "not a Ghost".
 */
export function classifyFile(params: {
  score: number
  churnNorm: number
  ageNorm: number
  commits90d: number
  todoCount: number
  path: string
  /** Files that import or reference this one; undefined when unknown */
  inboundRefs?: number
  /** From the reference scan; false (or unknown) means this file can never be a Ghost */
  ghostEligible?: boolean
}): HauntingType {
  const isGhost =
    params.inboundRefs === 0 &&
    params.ghostEligible === true &&
    params.commits90d === 0 &&
    params.ageNorm >= 0.7 &&
    ghostExclusion(params.path) === null
  if (params.churnNorm >= 0.6 && params.score >= 60) return 'cursed-relic'
  if (isGhost) return 'ghost'
  if (params.score >= 35 || params.todoCount >= 3) return 'tombstone'
  return 'healthy'
}

export function computeHauntingGrade(nodes: CryptNode[]): HauntingGrade {
  if (nodes.length === 0) return 'sanctified'
  const haunted = nodes.filter(n => n.type !== 'healthy').length
  const ratio = haunted / nodes.length
  if (ratio > 0.6) return 'cursed'
  if (ratio > 0.3) return 'haunted'
  if (ratio > 0.1) return 'restless'
  return 'sanctified'
}

/**
 * Recomputes a displayed score once the real TODO count is known.
 * The stored score was computed with `baseTodoCount` (usually 0); strip that bonus
 * to get the base, then re-add the bonus for `todoCount` via scoreFile.
 */
export function rescoreWithTodos(score: number, baseTodoCount: number, todoCount: number): number {
  const base = Math.max(0, score - Math.min(baseTodoCount * 4, 20))
  return scoreFile({ churnNorm: 0, ageNorm: 0, sizeNorm: base / 35, todoCount })
}
