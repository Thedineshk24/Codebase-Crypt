/**
 * I/O shell of the reference scan: choose which files to read, fetch their bodies,
 * then hand everything to the pure core in graph.ts.
 */
import { assessGhosts, buildRepoContext, computeReferenceGraph, type GhostAssessment, type ScanCompleteness } from './graph'
import { isAliasConfigPath } from './js'
import { basename } from './paths'
import { DETECTORS, scansSource } from './registry'
import type { ReferenceDetector } from './types'

/** Source files read per Summon (ADR 0001). */
export const SCAN_LIMIT = 400
/** Parallel body fetches against raw.githubusercontent.com. */
export const FETCH_CONCURRENCY = 16
/**
 * The scan stops fetching after this long so a Summon stays under 10 s; files not read by
 * then count as failed fetches, which limits Ghost detection instead of guessing.
 */
export const SCAN_DEADLINE_MS = 6000

const VENDORED_RE = /(?:^|\/)(?:node_modules|vendor|\.git|dist|build|out|\.next|coverage|__pycache__|site-packages|\.venv|venv)\//
const MINIFIED_RE = /\.min\.[cm]?js$/

const BUILD_CONFIG_RE = /(?:^|\/)(?:pyproject\.toml|setup\.cfg|setup\.py|Procfile|Makefile|Dockerfile[^/]*|[^/]*\.Dockerfile|(?:docker-)?compose[^/]*\.ya?ml)$/

export function isScannableSource(path: string, detectors: readonly ReferenceDetector[] = DETECTORS): boolean {
  return !VENDORED_RE.test(path) && !MINIFIED_RE.test(path) && scansSource(path, detectors)
}

/** Build/config files whose bodies the scan reads, shallowest first, capped per kind. */
export function selectConfigFiles(allPaths: readonly string[]): string[] {
  const usable = allPaths.filter(p => !VENDORED_RE.test(p))
  const byDepth = (a: string, b: string) => a.split('/').length - b.split('/').length || a.localeCompare(b)
  const pick = (pred: (p: string) => boolean, cap: number) => usable.filter(pred).sort(byDepth).slice(0, cap)
  return [
    ...pick(p => basename(p) === 'package.json', 80),
    ...pick(isAliasConfigPath, 30),
    ...pick(p => BUILD_CONFIG_RE.test(p), 30),
    ...pick(p => /(?:^|\/)(?:go\.mod|composer\.json|pubspec\.yaml)$/.test(p), 20),
    ...pick(p => /(?:^|\/)AndroidManifest\.xml$/.test(p) || /(?:^|\/)routes\.rb$/.test(p) || /\.csproj$/i.test(p), 20),
  ]
}

export async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

export interface ScanInput {
  /** Every blob path in the repository */
  allPaths: readonly string[]
  /** Paths shown in the Crypt (at most 120) */
  displayedPaths: readonly string[]
  /** True when the Git Trees API truncated the listing */
  treeTruncated: boolean
  /** Returns the file body, or null when it could not be fetched. Should honor `signal`. */
  fetchBody: (path: string, signal: AbortSignal) => Promise<string | null>
  /** Defaults to SCAN_DEADLINE_MS */
  deadlineMs?: number
}

export interface ReferenceScanResult extends GhostAssessment {
  completeness: ScanCompleteness
}

export async function scanReferences(input: ScanInput): Promise<ReferenceScanResult> {
  const { allPaths, displayedPaths, treeTruncated, fetchBody } = input
  const sources = allPaths.filter(p => isScannableSource(p))

  let toScan: string[]
  if (sources.length <= SCAN_LIMIT) {
    toScan = sources
  } else {
    // Over the limit no file can be a Ghost; still read displayed files first so the
    // importer counts shown for them are as complete as the budget allows.
    const displayed = new Set(displayedPaths)
    toScan = [...sources.filter(p => displayed.has(p)), ...sources.filter(p => !displayed.has(p))].slice(0, SCAN_LIMIT)
  }
  const configs = selectConfigFiles(allPaths).filter(p => !toScan.includes(p))

  const targets = [...toScan, ...configs]
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), input.deadlineMs ?? SCAN_DEADLINE_MS)
  const fetched = await mapWithConcurrency(targets, FETCH_CONCURRENCY, async p => {
    if (controller.signal.aborted) return null
    try {
      return await fetchBody(p, controller.signal)
    } catch {
      return null
    }
  }).finally(() => clearTimeout(timer))

  const sourceBodies = new Map<string, string>()
  const configBodies = new Map<string, string>()
  const allBodies = new Map<string, string>()
  let failed = 0
  targets.forEach((p, i) => {
    const body = fetched[i]
    if (body === null) {
      failed++
      return
    }
    allBodies.set(p, body)
    if (i < toScan.length) sourceBodies.set(p, body)
    if (i >= toScan.length || selectConfigFiles([p]).length > 0) configBodies.set(p, body)
  })

  const completeness: ScanCompleteness = {
    sourceFiles: sources.length,
    scannedFiles: sourceBodies.size,
    scanLimit: SCAN_LIMIT,
    limitedBy: treeTruncated
      ? 'tree_truncated'
      : sources.length > SCAN_LIMIT
        ? 'too_many_files'
        : failed > 0
          ? 'fetch_failed'
          : null,
  }

  const ctx = buildRepoContext(allPaths, configBodies)
  const graph = computeReferenceGraph(sourceBodies, ctx)
  return { ...assessGhosts({ displayedPaths, ctx, bodies: allBodies, graph, completeness }), completeness }
}
