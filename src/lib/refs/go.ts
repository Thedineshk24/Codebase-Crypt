import { basename, dirname } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * Go is package-level: importing a package references every non-test file in that
 * directory. `package main` is a program entry, never a Ghost. Without a go.mod the
 * module path is unknown, so an import only excludes candidate files — it never confirms one.
 */

interface GoModule {
  dir: string
  name: string
}

function modules(ctx: RepoContext): GoModule[] {
  const out: GoModule[] = []
  for (const [path, body] of ctx.configBodies) {
    if (basename(path) !== 'go.mod') continue
    const m = stripComments(body).match(/^module\s+"?([^\s"]+)"?/m)
    if (m) out.push({ dir: dirname(path), name: m[1] })
  }
  return out
}

function moduleFor(path: string, mods: readonly GoModule[]): GoModule | null {
  const dir = dirname(path)
  let best: GoModule | null = null
  for (const mod of mods) {
    const inScope = mod.dir === '' || dir === mod.dir || dir.startsWith(mod.dir + '/')
    if (!inScope) continue
    if (!best || mod.dir.length > best.dir.length) best = mod
  }
  return best
}

function packageName(body: string): string | null {
  const m = stripComments(body).match(/^\s*package\s+([A-Za-z_]\w*)/m)
  return m?.[1] ?? null
}

function goFilesIn(dir: string, ctx: RepoContext): string[] {
  const out: string[] = []
  for (const p of ctx.paths) {
    if (!p.endsWith('.go') || p.endsWith('_test.go')) continue
    if (dirname(p) === dir) out.push(p)
  }
  return out
}

function importSpecs(body: string): string[] {
  const src = stripComments(body)
  const specs: string[] = []
  const block = /import\s*\(([\s\S]*?)\)/g
  let m: RegExpExecArray | null
  while ((m = block.exec(src)) !== null) {
    const quoted = /"([^"]+)"/g
    let q: RegExpExecArray | null
    while ((q = quoted.exec(m[1])) !== null) specs.push(q[1])
  }
  const single = /import\s+(?:[.\w]+\s+)?"([^"]+)"/g
  while ((m = single.exec(src)) !== null) specs.push(m[1])
  return specs
}

function dirForImport(spec: string, mod: GoModule): string | null {
  if (spec !== mod.name && !spec.startsWith(mod.name + '/')) return null
  const rel = spec === mod.name ? '' : spec.slice(mod.name.length + 1)
  if (!mod.dir) return rel
  return rel ? `${mod.dir}/${rel}` : mod.dir
}

/** When the module path is unknown, the longest repo directory that suffixes the import. */
function suffixDir(spec: string, ctx: RepoContext): string | null {
  const parts = spec.split('/')
  for (let n = Math.min(parts.length, 8); n >= 1; n--) {
    const suffix = parts.slice(-n).join('/')
    if (goFilesIn(suffix, ctx).length > 0) return suffix
  }
  return null
}

export function detectGo(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const mod = moduleFor(path, modules(ctx))
  for (const spec of importSpecs(body)) {
    if (!mod) {
      const dir = suffixDir(spec, ctx)
      if (dir !== null) unresolved.push({ specifier: spec, candidates: goFilesIn(dir, ctx) })
      continue
    }
    const dir = dirForImport(spec, mod)
    if (dir === null) continue
    const files = goFilesIn(dir, ctx)
    for (const f of files) refs.add(f)
  }
  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const goDetector: ReferenceDetector = {
  id: 'go',
  language: 'Go',
  scans: path => path.endsWith('.go'),
  covers: path => path.endsWith('.go') && !path.endsWith('_test.go'),
  ghostCandidate: (_path, body) => {
    const pkg = packageName(body)
    return pkg !== null && pkg !== 'main'
  },
  detect: detectGo,
}
