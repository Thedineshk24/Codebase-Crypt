import type { DetectorResult, ReferenceDetector, RepoContext } from './types'
import { declaredNames, stripCode, topLevel } from './words'

/**
 * Name search for languages that call code without importing the file.
 * A file is unreferenced when none of its top-level names appears, on a word
 * boundary, in any other scanned file. A file that declares nothing recognizable
 * is never a Ghost. Rails controllers, jobs, mailers, and channels are loaded
 * by convention and are never Ghosts.
 */

const NAME_EXT_RE = /\.(?:java|kt|kts|cs|swift|scala|ex|exs)$/
const RAILS_APP_RE = /(?:^|\/)app\/.+\.rb$/
const RAILS_CONVENTION_RE = /(?:^|\/)app\/(?:controllers|jobs|mailers|channels)\//

const TYPE_RE = /\b(?:class|interface|enum|record|struct|protocol|actor|object|trait|typealias|@interface)\s+([A-Za-z_][\w]*)/g
const FUN_RE = /\b(?:fun|func|def|type)\s+([A-Za-z_][\w]*)/g

function railsApp(path: string): boolean {
  return RAILS_APP_RE.test(path) && !RAILS_CONVENTION_RE.test(path)
}

function scans(path: string): boolean {
  return NAME_EXT_RE.test(path) || railsApp(path)
}

function hashComments(path: string): boolean {
  return path.endsWith('.rb') || path.endsWith('.ex') || path.endsWith('.exs')
}

export function declaredNamesIn(path: string, body: string): string[] {
  if (path.endsWith('.ex') || path.endsWith('.exs')) {
    const src = stripCode(body, hashComments(path))
    const names = new Set<string>()
    const re = /\bdefmodule\s+([A-Z][\w.]*)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(src)) !== null) {
      names.add(m[1])
      const last = m[1].split('.').pop()
      if (last) names.add(last)
    }
    return [...names]
  }
  if (path.endsWith('.rb')) {
    const src = stripCode(body, hashComments(path))
    const names = new Set<string>()
    const re = /\b(?:class|module)\s+([A-Z][\w:]*)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(src)) !== null) {
      names.add(m[1])
      const last = m[1].split('::').pop()
      if (last) names.add(last)
    }
    return [...names]
  }
  if (!NAME_EXT_RE.test(path)) return []
  const region = topLevel(stripCode(body, false))
  const names = new Set<string>([
    ...declaredNames(region, TYPE_RE),
    ...declaredNames(region, FUN_RE),
  ])
  return [...names]
}

function tokens(body: string): string[] {
  return body.match(/[A-Za-z_][\w$]*(?:::[A-Za-z_][\w$]*|\.[A-Za-z_][\w$]*)*/g) ?? []
}

export function detectNames(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const seen = new Set<string>()
  for (const token of tokens(body)) {
    const keys = [token, ...token.split(/::|\./).filter(Boolean)]
    for (const key of keys) {
      if (seen.has(key)) continue
      seen.add(key)
      const decls = ctx.declarations.get(key)
      if (!decls) continue
      for (const decl of decls) if (decl !== path) refs.add(decl)
    }
  }
  return { refs: [...refs], unresolved: [] }
}

export const namesDetector: ReferenceDetector = {
  id: 'names',
  language: 'Name search',
  scans,
  covers: scans,
  declares: declaredNamesIn,
  ghostCandidate: (path, body) => declaredNamesIn(path, body).length > 0,
  detect: detectNames,
}
