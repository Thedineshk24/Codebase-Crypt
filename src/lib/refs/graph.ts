/**
 * Pure core of the reference scan: repo context from config files, the reference graph
 * from source bodies, and per-file Ghost eligibility. No I/O, so property tests drive it.
 */
import type { GhostDetection } from '@/types'
import { ghostExclusion } from './exclusions'
import { parseAliasConfigs, parsePackages, resolveJsPath } from './js'
import { basename, collectDirs, dirname, indexStems, joinPath } from './paths'
import { computePythonRoots, pythonEntryModules, resolvePythonModule } from './python'
import { DETECTORS } from './registry'
import type { ReferenceDetector, RepoContext } from './types'
import { mentionsName } from './words'

export function buildRepoContext(
  allPaths: Iterable<string>,
  configBodies: ReadonlyMap<string, string> = new Map(),
): RepoContext {
  const paths = new Set(allPaths)
  const dirs = collectDirs(paths)
  return {
    paths,
    dirs,
    stems: indexStems(paths),
    configBodies,
    aliasConfigs: parseAliasConfigs(configBodies),
    packages: parsePackages(configBodies, paths, dirs),
    pythonRoots: computePythonRoots(paths, dirs),
    declarations: new Map(),
  }
}

export interface ReferenceGraph {
  /** target path → paths of the other files that reference it */
  importers: Map<string, Set<string>>
  /** Paths an unresolved import could point to */
  unresolvedTargets: Set<string>
}

export function computeReferenceGraph(
  bodies: ReadonlyMap<string, string>,
  ctx: RepoContext,
  detectors: readonly ReferenceDetector[] = DETECTORS,
): ReferenceGraph {
  // Phase 1: declared names → declaring paths (name-search detectors).
  const declarations = new Map<string, string[]>()
  for (const [path, body] of bodies) {
    for (const d of detectors) {
      if (!d.declares || !d.scans(path)) continue
      for (const name of d.declares(path, body)) {
        const list = declarations.get(name)
        if (list) list.push(path)
        else declarations.set(name, [path])
      }
    }
  }
  const fullCtx: RepoContext = declarations.size > 0 ? { ...ctx, declarations } : ctx

  const importers = new Map<string, Set<string>>()
  const unresolvedTargets = new Set<string>()
  for (const [path, body] of bodies) {
    for (const d of detectors) {
      if (!d.scans(path)) continue
      const result = d.detect(path, body, fullCtx)
      for (const ref of result.refs) {
        if (ref === path) continue
        const set = importers.get(ref)
        if (set) set.add(path)
        else importers.set(ref, new Set([path]))
      }
      for (const u of result.unresolved) for (const c of u.candidates) if (c !== path) unresolvedTargets.add(c)
    }
  }
  // A name that appears in a manifest, route, or project file is in use.
  if (declarations.size > 0 && ctx.configBodies.size > 0) {
    const blobs = [...ctx.configBodies.values()]
    for (const [name, declPaths] of declarations) {
      if (!blobs.some(body => mentionsName(body, name))) continue
      for (const decl of declPaths) {
        const set = importers.get(decl)
        if (set) set.add('\0config')
        else importers.set(decl, new Set(['\0config']))
      }
    }
  }
  return { importers, unresolvedTargets }
}

const PATH_TOKEN_RE = /[\w./-]+\.(?:[cm]?[jt]sx?|scala|swift|java|dart|php|kts|cpp|cxx|hpp|hxx|exs|cs|kt|go|rs|rb|ex|cc|hh|py|h|c)\b|(?:\.{0,2}\/)?[\w-]+(?:\/[\w.-]+)+/g

/**
 * Files named in build or config files: package.json main/module/bin/exports/scripts,
 * pyproject/setup.cfg/setup.py entry points, Dockerfile/Procfile/compose/Makefile commands.
 */
export function namedInConfigs(ctx: RepoContext): Set<string> {
  const named = new Set<string>()
  for (const pkg of ctx.packages) pkg.entries.forEach(e => named.add(e))
  const idx = { paths: ctx.paths, dirs: ctx.dirs, mainByDir: new Map<string, string>() }
  for (const [path, body] of ctx.configBodies) {
    if (basename(path) === 'package.json' || /(?:tsconfig|jsconfig)[^/]*\.json$/.test(path)) continue
    for (const mod of pythonEntryModules(body)) {
      const hit = resolvePythonModule(mod, ctx)
      if (hit) named.add(hit)
    }
    const dir = dirname(path)
    for (const token of body.match(PATH_TOKEN_RE) ?? []) {
      for (const from of [dir, '']) {
        const base = joinPath(from, token)
        if (base === null) continue
        const hit = resolveJsPath(base, idx) ?? (ctx.paths.has(base + '.py') ? base + '.py' : null)
        if (hit) named.add(hit)
      }
    }
  }
  return named
}

/** True when another fetched body mentions `path`'s file name (e.g. `forks/Foo.dom.js` in a build script). */
function mentionedByName(path: string, bodies: ReadonlyMap<string, string>): boolean {
  const name = basename(path)
  for (const [other, body] of bodies) {
    if (other !== path && body.includes(name)) return true
  }
  return false
}

const LANGUAGE_BY_EXT: Record<string, string> = {
  go: 'Go', rs: 'Rust', php: 'PHP', dart: 'Dart', rb: 'Ruby', c: 'C', h: 'C/C++', cc: 'C++', cpp: 'C++',
  cxx: 'C++', hpp: 'C++', hh: 'C++', java: 'Java', kt: 'Kotlin', kts: 'Kotlin', cs: 'C#', swift: 'Swift',
  ex: 'Elixir', exs: 'Elixir', scala: 'Scala', m: 'Objective-C', mm: 'Objective-C', lua: 'Lua', r: 'R',
  jl: 'Julia', hs: 'Haskell', erl: 'Erlang', clj: 'Clojure', fs: 'F#', vue: 'Vue', svelte: 'Svelte',
  sh: 'Shell', zig: 'Zig', nim: 'Nim', ml: 'OCaml', pl: 'Perl', groovy: 'Groovy',
}

/** The most common programming language among `paths`, for the `unsupported` status. */
export function dominantLanguage(paths: readonly string[]): string {
  const counts = new Map<string, number>()
  for (const p of paths) {
    const ext = p.slice(p.lastIndexOf('.') + 1).toLowerCase()
    const lang = LANGUAGE_BY_EXT[ext]
    if (lang) counts.set(lang, (counts.get(lang) ?? 0) + 1)
  }
  let best = 'Unknown'
  let max = 0
  for (const [lang, n] of counts) if (n > max) [best, max] = [lang, n]
  return best
}

export interface ScanCompleteness {
  /** Source files any detector scans */
  sourceFiles: number
  scannedFiles: number
  scanLimit: number
  /** Set when the scan did not see every source file */
  limitedBy: 'too_many_files' | 'tree_truncated' | 'fetch_failed' | null
}

export interface GhostAssessment {
  inboundRefs: Map<string, number>
  ghostEligible: Map<string, boolean>
  ghostDetection: GhostDetection
}

export function assessGhosts(input: {
  displayedPaths: readonly string[]
  ctx: RepoContext
  /** Every fetched body: scanned source files and config files */
  bodies: ReadonlyMap<string, string>
  graph: ReferenceGraph
  completeness: ScanCompleteness
  detectors?: readonly ReferenceDetector[]
}): GhostAssessment {
  const { displayedPaths, ctx, bodies, graph, completeness } = input
  const detectors = input.detectors ?? DETECTORS
  const covered = (p: string) => {
    const body = bodies.get(p)
    return detectors.some(d => {
      if (!d.covers(p)) return false
      if (!d.ghostCandidate) return true
      if (body === undefined) return false
      return d.ghostCandidate(p, body)
    })
  }

  let ghostDetection: GhostDetection
  if (!displayedPaths.some(covered)) {
    ghostDetection = { status: 'unsupported', language: dominantLanguage(displayedPaths) }
  } else if (completeness.limitedBy) {
    ghostDetection = {
      status: 'limited',
      reason: completeness.limitedBy,
      scannedFiles: completeness.scannedFiles,
      sourceFiles: completeness.sourceFiles,
      scanLimit: completeness.scanLimit,
    }
  } else {
    ghostDetection = { status: 'full', scannedFiles: completeness.scannedFiles }
  }

  const named = namedInConfigs(ctx)
  const inboundRefs = new Map<string, number>()
  const ghostEligible = new Map<string, boolean>()
  for (const p of displayedPaths) {
    const refs = graph.importers.get(p)?.size ?? 0
    inboundRefs.set(p, refs)
    const eligible =
      ghostDetection.status === 'full' &&
      covered(p) &&
      ghostExclusion(p) === null &&
      !named.has(p) &&
      !graph.unresolvedTargets.has(p) &&
      !mentionedByName(p, bodies)
    ghostEligible.set(p, eligible)
  }
  return { inboundRefs, ghostEligible, ghostDetection }
}
