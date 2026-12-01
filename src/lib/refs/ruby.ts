import { dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * Ruby files under `lib/` are referenced by `require_relative` and by `require`
 * resolved against `lib/`. `config/` is scanned so a route file can keep a library
 * alive, but config files themselves are not Ghost candidates.
 * Rails `app/` code is name-search, not this graph.
 */

function under(path: string, dir: string): boolean {
  return path === dir || path.startsWith(dir + '/') || new RegExp(`(?:^|/)${dir}/`).test(path)
}

function withRb(spec: string): string {
  return spec.endsWith('.rb') ? spec : `${spec}.rb`
}

export function detectRuby(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const src = stripComments(body, true)
  const fromDir = dirname(path)

  const relative = /require_relative\s+['"]([^'"]+)['"]/g
  let m: RegExpExecArray | null
  while ((m = relative.exec(src)) !== null) {
    const hit = joinPath(fromDir, withRb(m[1]))
    if (hit && ctx.paths.has(hit)) {
      refs.add(hit)
      continue
    }
    const short = withRb(m[1]).split('/').pop()?.replace(/\.rb$/, '') ?? ''
    const candidates = (ctx.stems.get(short.toLowerCase()) ?? []).filter(p => p.endsWith('.rb'))
    if (candidates.length > 0) unresolved.push({ specifier: m[1], candidates: [...candidates] })
  }

  const absolute = /(?<!_)require\s+['"]([^'"]+)['"]/g
  while ((m = absolute.exec(src)) !== null) {
    const rel = withRb(m[1])
    const lib = rel.startsWith('lib/') ? rel : `lib/${rel}`
    if (ctx.paths.has(lib)) {
      refs.add(lib)
      continue
    }
    // A stdlib require that matches nothing in lib/ is not a repo reference.
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const rubyDetector: ReferenceDetector = {
  id: 'ruby',
  language: 'Ruby',
  scans: path => path.endsWith('.rb') && (under(path, 'lib') || under(path, 'config')),
  covers: path => path.endsWith('.rb') && under(path, 'lib'),
  detect: detectRuby,
}
