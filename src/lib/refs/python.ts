import { basename, dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'

const SCAN_RE = /\.pyi?$/
const COVER_RE = /\.py$/

/**
 * Import roots, as directory prefixes: the repo root, `src/` and `lib/` when present, and
 * the parent of every top-level package (a dir with `__init__.py` whose parent has none),
 * which covers monorepo layouts like `libs/foo/foo/__init__.py`.
 */
export function computePythonRoots(paths: ReadonlySet<string>, dirs: ReadonlySet<string>): string[] {
  const roots = new Set<string>([''])
  for (const d of ['src', 'lib', 'python']) if (dirs.has(d)) roots.add(d + '/')
  for (const p of paths) {
    if (basename(p) !== '__init__.py') continue
    let pkg = dirname(p)
    while (pkg && paths.has(dirname(pkg) ? dirname(pkg) + '/__init__.py' : '__init__.py')) pkg = dirname(pkg)
    const parent = dirname(pkg)
    roots.add(parent ? parent + '/' : '')
  }
  return [...roots]
}

interface ModuleHit {
  /** module.py or package/__init__.py */
  file: string | null
  /** true when the module exists in the repo (as a file or a namespace package dir) */
  found: boolean
  /** Directory of the module when it is a package (for `from pkg import submodule`) */
  pkgDir: string | null
}

function resolveModuleAt(base: string, ctx: RepoContext): ModuleHit {
  if (ctx.paths.has(base + '.py')) return { file: base + '.py', found: true, pkgDir: null }
  if (ctx.paths.has(base + '/__init__.py')) return { file: base + '/__init__.py', found: true, pkgDir: base }
  if (ctx.paths.has(base + '.pyi')) return { file: null, found: true, pkgDir: null }
  if (base && ctx.dirs.has(base)) return { file: null, found: true, pkgDir: base } // namespace package
  return { file: null, found: false, pkgDir: null }
}

/**
 * Resolves an absolute dotted module from each root. Adds every file executed by the
 * import (parent `__init__.py`s and the module itself) to `refs`.
 */
function resolveAbsolute(
  dotted: string,
  roots: readonly string[],
  ctx: RepoContext,
  refs: Set<string>,
): ModuleHit & { prefixFound: boolean } {
  const segs = dotted.split('.')
  let prefixFound = false
  for (const root of roots) {
    const rootDir = root.replace(/\/$/, '')
    const chain: string[] = []
    let hit: ModuleHit = { file: null, found: false, pkgDir: null }
    for (let i = 0; i < segs.length; i++) {
      const base = joinPath(rootDir, segs.slice(0, i + 1).join('/'))
      if (base === null) break
      hit = resolveModuleAt(base, ctx)
      if (!hit.found) break
      if (hit.file) chain.push(hit.file)
      if (i < segs.length - 1) prefixFound = true
    }
    if (hit.found) {
      chain.forEach(f => refs.add(f))
      return { ...hit, prefixFound }
    }
  }
  return { file: null, found: false, pkgDir: null, prefixFound }
}

function stemCandidates(names: string[], ctx: RepoContext): string[] {
  const out = new Set<string>()
  for (const n of names) {
    for (const p of ctx.stems.get(n.toLowerCase()) ?? []) if (COVER_RE.test(p)) out.add(p)
  }
  return [...out]
}

/** Joins `\` continuations so multi-line statements match line-based patterns. */
function joinContinuations(body: string): string {
  return body.replace(/\\\r?\n/g, ' ')
}

const IMPORT_RE = /^[ \t]*import[ \t]+([^\n#;]+)/gm
const FROM_RE = /^[ \t]*from[ \t]+(\.*)([\w.]*)[ \t]+import[ \t]+(\([^)]*\)|[^\n#;]+)/gm
const DYNAMIC_RE = /\b(?:import_module|__import__)\s*\(\s*(['"])([\w.]+)\1/g
/** Dotted strings such as Django/Celery settings: 'myapp.middleware.Auth', 'pkg.mod:app' */
const DOTTED_STRING_RE = /(['"])([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)+)(?::[\w.]+)?\1/g

function splitNames(list: string): string[] {
  return list
    .replace(/[()]/g, ' ')
    .split(',')
    .map(s => s.trim().split(/\s+as\s+/)[0].trim())
    .filter(s => /^[\w.*]+$/.test(s))
}

export function detectPython(path: string, raw: string, ctx: RepoContext): DetectorResult {
  const body = joinContinuations(raw)
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const fileDir = dirname(path)
  // Scripts can import siblings (sys.path[0] is the script's dir), so it is tried last.
  const roots = [...ctx.pythonRoots, fileDir ? fileDir + '/' : '']

  const absoluteImport = (dotted: string) => {
    const hit = resolveAbsolute(dotted, roots, ctx, refs)
    if (hit.found) return
    const last = dotted.split('.').pop() ?? dotted
    const candidates = stemCandidates([last], ctx)
    // Unknown and not matching any repo file: a third-party or stdlib module.
    if (candidates.length > 0 || hit.prefixFound) unresolved.push({ specifier: dotted, candidates })
  }

  let m: RegExpExecArray | null
  IMPORT_RE.lastIndex = 0
  while ((m = IMPORT_RE.exec(body)) !== null) {
    for (const name of splitNames(m[1])) absoluteImport(name)
  }

  FROM_RE.lastIndex = 0
  while ((m = FROM_RE.exec(body)) !== null) {
    const dots = m[1].length
    const mod = m[2]
    const names = splitNames(m[3]).filter(n => n !== '*')
    if (dots === 0) {
      const hit = resolveAbsolute(mod, roots, ctx, refs)
      if (hit.found) {
        if (hit.pkgDir) {
          for (const n of names) {
            const sub = resolveModuleAt(joinPath(hit.pkgDir, n.replace(/\./g, '/')) ?? '', ctx)
            if (sub.file) refs.add(sub.file)
          }
        }
        continue
      }
      const last = mod.split('.').pop() ?? mod
      const candidates = stemCandidates([last, ...names], ctx)
      if (candidates.length > 0 || hit.prefixFound) unresolved.push({ specifier: mod, candidates })
      continue
    }
    // Relative: one dot is the importer's package, each extra dot goes up one level.
    let baseDir: string | null = fileDir
    for (let i = 1; i < dots && baseDir !== null; i++) baseDir = baseDir ? dirname(baseDir) : null
    let found = false
    if (baseDir !== null) {
      let pkgDir: string | null = baseDir
      const baseInit = baseDir ? baseDir + '/__init__.py' : '__init__.py'
      if (ctx.paths.has(baseInit)) refs.add(baseInit)
      if (mod) {
        const segs = mod.split('.')
        // Parent __init__.py files between baseDir and the module run on import too.
        for (let i = 1; i < segs.length; i++) {
          const parent = joinPath(baseDir, segs.slice(0, i).join('/'))
          if (parent !== null && ctx.paths.has(parent + '/__init__.py')) refs.add(parent + '/__init__.py')
        }
        const target = joinPath(baseDir, segs.join('/'))
        const hit = target === null ? null : resolveModuleAt(target, ctx)
        if (hit?.file) refs.add(hit.file)
        found = hit?.found ?? false
        pkgDir = hit?.pkgDir ?? null
      }
      if (pkgDir !== null) {
        let allNamesFound = true
        for (const n of names) {
          const sub = resolveModuleAt(joinPath(pkgDir, n) ?? '', ctx)
          if (sub.file) refs.add(sub.file)
          else if (!sub.found) allNamesFound = false
        }
        // `from . import x`: x is a submodule or a name defined in __init__.py.
        if (!mod) found = allNamesFound || ctx.paths.has(pkgDir ? pkgDir + '/__init__.py' : '__init__.py')
      }
    }
    if (!found) {
      const last = mod.split('.').pop() ?? ''
      unresolved.push({ specifier: '.'.repeat(dots) + mod, candidates: stemCandidates([last, ...names].filter(Boolean), ctx) })
    }
  }

  DYNAMIC_RE.lastIndex = 0
  while ((m = DYNAMIC_RE.exec(body)) !== null) absoluteImport(m[2])

  // Dotted strings that name a repo module count as references; misses are ignored.
  DOTTED_STRING_RE.lastIndex = 0
  while ((m = DOTTED_STRING_RE.exec(body)) !== null) {
    const segs = m[2].split('.')
    for (const n of [segs.length, segs.length - 1]) {
      if (n < 1) continue
      const hit = resolveAbsolute(segs.slice(0, n).join('.'), ctx.pythonRoots, ctx, refs)
      if (hit.file) break
    }
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const pythonDetector: ReferenceDetector = {
  id: 'python',
  language: 'Python',
  scans: path => SCAN_RE.test(path),
  covers: path => COVER_RE.test(path),
  detect: detectPython,
}

/**
 * Module paths named as entry points in pyproject.toml / setup.cfg / setup.py / Procfile /
 * Dockerfile: `pkg.cli:main`, `python -m pkg.tool`, `uvicorn app.main:app`.
 */
export function pythonEntryModules(text: string): string[] {
  const out = new Set<string>()
  let m: RegExpExecArray | null
  const attr = /([A-Za-z_][\w]*(?:\.[A-Za-z_]\w*)*):[A-Za-z_][\w.]*/g
  while ((m = attr.exec(text)) !== null) out.add(m[1])
  const dashM = /-m\s+([A-Za-z_][\w.]*)/g
  while ((m = dashM.exec(text)) !== null) out.add(m[1])
  return [...out]
}

/** Resolves a dotted module to the repo file it names, if any (no side effects). */
export function resolvePythonModule(dotted: string, ctx: RepoContext): string | null {
  const refs = new Set<string>()
  const hit = resolveAbsolute(dotted, ctx.pythonRoots, ctx, refs)
  return hit.file
}
