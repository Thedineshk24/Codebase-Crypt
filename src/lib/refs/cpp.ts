import { dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * C and C++ headers are referenced by `#include`. Source files (.c, .cc, .cpp, .cxx)
 * are translation units, never Ghosts. A quoted include resolves beside the file first;
 * several repo headers matching one include exclude all of them.
 */

const SOURCE_RE = /\.(?:c|cc|cpp|cxx)$/
const HEADER_RE = /\.(?:h|hh|hpp|hxx)$/

function matches(spec: string, ctx: RepoContext): string[] {
  const norm = spec.replace(/^\.\//, '')
  const out: string[] = []
  for (const p of ctx.paths) {
    if (p === norm || p.endsWith('/' + norm)) out.push(p)
  }
  return out
}

export function detectCpp(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const src = stripComments(body)
  const fromDir = dirname(path)

  const quoted = /#\s*include\s*"([^"]+)"/g
  let m: RegExpExecArray | null
  while ((m = quoted.exec(src)) !== null) {
    const beside = joinPath(fromDir, m[1])
    if (beside && ctx.paths.has(beside)) {
      refs.add(beside)
      continue
    }
    const found = matches(m[1], ctx)
    if (found.length === 1) refs.add(found[0])
    else if (found.length > 1) unresolved.push({ specifier: m[1], candidates: found })
  }

  const angled = /#\s*include\s*<([^>]+)>/g
  while ((m = angled.exec(src)) !== null) {
    const found = matches(m[1], ctx).filter(p => HEADER_RE.test(p))
    if (found.length === 1) refs.add(found[0])
    else if (found.length > 1) unresolved.push({ specifier: m[1], candidates: found })
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const cppDetector: ReferenceDetector = {
  id: 'cpp',
  language: 'C/C++',
  scans: path => SOURCE_RE.test(path) || HEADER_RE.test(path),
  covers: path => HEADER_RE.test(path),
  detect: detectCpp,
}
