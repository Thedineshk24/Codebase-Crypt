import { basename, dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * Dart `import` / `export` / `part`. Relative URIs resolve from the file.
 * `package:<name>/...` resolves through a pubspec.yaml of that name, under its `lib/`.
 * Any other package is outside this repo and is ignored.
 */

interface Pubspec {
  dir: string
  name: string
}

function pubspecs(ctx: RepoContext): Pubspec[] {
  const out: Pubspec[] = []
  for (const [path, body] of ctx.configBodies) {
    if (basename(path) !== 'pubspec.yaml') continue
    const m = body.match(/^name:\s*['"]?([A-Za-z_][\w]*)['"]?/m)
    if (m) out.push({ dir: dirname(path), name: m[1] })
  }
  return out
}

export function detectDart(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const src = stripComments(body)
  const specs = pubspecs(ctx)
  const fromDir = dirname(path)
  const re = /(?:import|export|part)\s+['"]([^'"]+)['"]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src)) !== null) {
    const uri = m[1]
    if (uri.startsWith('dart:')) continue
    if (uri.startsWith('package:')) {
      const slash = uri.indexOf('/')
      if (slash < 0) continue
      const name = uri.slice('package:'.length, slash)
      const rest = uri.slice(slash + 1)
      const spec = specs.find(s => s.name === name)
      if (!spec) continue
      const hit = joinPath(spec.dir, `lib/${rest}`)
      if (hit && ctx.paths.has(hit)) refs.add(hit)
      else {
        const short = basename(rest).replace(/\.dart$/, '')
        const candidates = (ctx.stems.get(short.toLowerCase()) ?? []).filter(p => p.endsWith('.dart'))
        if (candidates.length > 0) unresolved.push({ specifier: uri, candidates: [...candidates] })
      }
      continue
    }
    const hit = joinPath(fromDir, uri)
    if (hit && ctx.paths.has(hit)) {
      refs.add(hit)
      continue
    }
    const short = basename(uri).replace(/\.dart$/, '')
    const candidates = (ctx.stems.get(short.toLowerCase()) ?? []).filter(p => p.endsWith('.dart'))
    if (candidates.length > 0) unresolved.push({ specifier: uri, candidates: [...candidates] })
  }
  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const dartDetector: ReferenceDetector = {
  id: 'dart',
  language: 'Dart',
  scans: path => path.endsWith('.dart'),
  covers: path => path.endsWith('.dart'),
  detect: detectDart,
}
