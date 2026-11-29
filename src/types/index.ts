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

export interface CryptData {
  owner: string
  repo: string
  nodes: CryptNode[]
  hauntingGrade: HauntingGrade
  truncated: boolean
  analyzedAt: number
  ghostDetection: GhostDetection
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
