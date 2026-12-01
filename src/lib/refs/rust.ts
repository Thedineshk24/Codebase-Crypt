import { basename, dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * A Rust file is referenced when a `mod` (or `include!`) reaches it.
 * Crate roots — lib.rs, main.rs, build.rs, and bin/ — are programs, not Ghosts.
 * Child modules of `foo.rs` live in `foo/`; children of `foo/mod.rs` and of a crate root
 * live beside that file.
 */

function isCrateRoot(path: string): boolean {
  const base = basename(path)
  if (base === 'lib.rs' || base === 'main.rs' || base === 'build.rs') return true
  return /(?:^|\/)bin\/[^/]+\.rs$/.test(path)
}

function moduleDir(path: string): string {
  if (basename(path) === 'mod.rs' || isCrateRoot(path)) return dirname(path)
  const dir = dirname(path)
  const name = basename(path).replace(/\.rs$/, '')
  return dir ? `${dir}/${name}` : name
}

export function detectRust(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const src = stripComments(body)
  const dir = dirname(path)
  const owned = moduleDir(path)

  const includeRe = /include!\s*\(\s*"([^"]+\.rs)"\s*\)/g
  let m: RegExpExecArray | null
  while ((m = includeRe.exec(src)) !== null) {
    const hit = joinPath(dir, m[1])
    if (hit && ctx.paths.has(hit)) refs.add(hit)
  }

  const modRe = /((?:#\[[^\]]*\]\s*)*)(?:pub(?:\([^)]*\))?\s+)?mod\s+([A-Za-z_]\w*)\s*([{};])/g
  while ((m = modRe.exec(src)) !== null) {
    const pathAttr = /#\[\s*path\s*=\s*"([^"]+)"\s*\]/.exec(m[1])?.[1]
    const name = m[2]
    const closer = m[3]
    if (closer === '{' && !pathAttr) continue
    const candidates: string[] = []
    if (pathAttr) {
      const hit = joinPath(dir, pathAttr)
      if (hit) candidates.push(hit)
    } else {
      const file = joinPath(owned, `${name}.rs`)
      const modrs = joinPath(owned, `${name}/mod.rs`)
      if (file) candidates.push(file)
      if (modrs) candidates.push(modrs)
    }
    const found = candidates.filter(p => ctx.paths.has(p))
    if (found.length > 0) {
      found.forEach(p => refs.add(p))
      continue
    }
    const stems = (ctx.stems.get(name.toLowerCase()) ?? []).filter(p => p.endsWith('.rs'))
    if (stems.length > 0) unresolved.push({ specifier: name, candidates: [...stems] })
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const rustDetector: ReferenceDetector = {
  id: 'rust',
  language: 'Rust',
  scans: path => path.endsWith('.rs'),
  covers: path => path.endsWith('.rs') && !isCrateRoot(path),
  detect: detectRust,
}
