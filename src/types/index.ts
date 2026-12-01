export type HauntingType = 'ghost' | 'cursed-relic' | 'tombstone' | 'healthy'
export type HauntingGrade = 'sanctified' | 'restless' | 'haunted' | 'cursed'

export interface FileMetrics {
  path: string
  sizeBytes: number
  commits90d: number
  daysSinceLastEdit: number
  loc?: number
  todoCount?: number
  /** Number of other scanned files that import or reference this file. */
  inboundRefs?: number
}

export interface CryptNode {
  id: string
  path: string
  metrics: FileMetrics
  score: number
  type: HauntingType
  reasons: string[]
  directory: string
}

/** One sampled moment in a Séance. `nodes` is keyed by CryptNode id. */
export interface SeanceNodeState {
  score: number
  type: HauntingType
  commits90d?: number
  daysSinceLastEdit?: number
}

export interface SeanceFrame {
  /** Days before the Summon. 0 is today. */
  daysAgo: number
  label: string
  hauntingGrade: HauntingGrade
  nodes: Record<string, SeanceNodeState>
}

export type SeanceKind = 'commits' | 'story' | 'unavailable'

export interface Seance {
  kind: SeanceKind
  /** Oldest first. The last frame is today when a séance can play. */
  frames: SeanceFrame[]
  /** Plain-language limit: story vs live commits, or why playback is off. */
  note: string
}

export interface CryptData {
  owner: string
  repo: string
  nodes: CryptNode[]
  hauntingGrade: HauntingGrade
  truncated: boolean
  analyzedAt: number
  ghostDetection: GhostDetection
  seance?: Seance
}

/**
 * How complete the reference scan was, for the HUD.
 * - `full`: every source file with a detector was scanned; Ghosts are trustworthy.
 * - `limited`: the scan was incomplete (too many source files, a truncated tree, or failed
 *   fetches), so no file is a Ghost. `inboundRefs` are lower bounds.
 * - `unsupported`: no displayed file is in a language with a detector.
 */
export type GhostDetection =
  | { status: 'full'; scannedFiles: number }
  | {
      status: 'limited'
      reason: 'too_many_files' | 'tree_truncated' | 'fetch_failed'
      scannedFiles: number
      sourceFiles: number
      scanLimit: number
    }
  | { status: 'unsupported'; language: string }
