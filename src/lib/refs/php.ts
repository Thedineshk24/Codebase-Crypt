import { basename, dirname, joinPath } from './paths'
import type { DetectorResult, ReferenceDetector, RepoContext, UnresolvedRef } from './types'
import { stripComments } from './words'

/**
 * PHP references are `use`, `require`/`include`, and fully-qualified class names.
 * Namespaces map through composer.json PSR-4. A `use` that does not resolve excludes
 * every same-named file instead of guessing which one is dead.
 */

interface Psr4 {
  prefix: string
  dir: string
}

function psr4Maps(ctx: RepoContext): Psr4[] {
  const maps: Psr4[] = []
  for (const [path, body] of ctx.configBodies) {
    if (basename(path) !== 'composer.json') continue
    let parsed: { autoload?: { 'psr-4'?: Record<string, string | string[]> } }
    try {
      parsed = JSON.parse(body) as typeof parsed
    } catch {
      continue
    }
    const table = parsed.autoload?.['psr-4']
    if (!table) continue
    const base = dirname(path)
    for (const [prefix, target] of Object.entries(table)) {
      const dirs = Array.isArray(target) ? target : [target]
      const norm = prefix.replace(/\\+$/, '')
      for (const dir of dirs) {
        const rel = dir.replace(/^\.?\//, '').replace(/\/$/, '')
        const full = base ? (rel ? `${base}/${rel}` : base) : rel
        maps.push({ prefix: norm, dir: full })
      }
    }
  }
  return maps.sort((a, b) => b.prefix.length - a.prefix.length)
}

function resolveClass(fqcn: string, maps: readonly Psr4[], ctx: RepoContext): string[] {
  const name = fqcn.replace(/^\\/, '')
  const hits: string[] = []
  let best = -1
  const matched: Psr4[] = []
  for (const map of maps) {
    if (name !== map.prefix && !name.startsWith(map.prefix + '\\')) continue
    if (map.prefix.length < best) continue
    if (map.prefix.length > best) {
      best = map.prefix.length
      matched.length = 0
    }
    matched.push(map)
  }
  for (const map of matched) {
    const rest = name.slice(map.prefix.length).replace(/^\\/, '').replace(/\\/g, '/')
    if (!rest) continue
    const file = (map.dir ? `${map.dir}/` : '') + rest + '.php'
    if (ctx.paths.has(file)) hits.push(file)
  }
  return hits
}

function phpUses(body: string): string[] {
  const src = stripComments(body)
  const names: string[] = []
  const group = /use\s+(?:function\s+|const\s+)?\\?([A-Za-z_][\w\\]*)\\\{([^}]+)\}/g
  let m: RegExpExecArray | null
  while ((m = group.exec(src)) !== null) {
    const prefix = m[1]
    for (const part of m[2].split(',')) {
      const raw = part.trim().split(/\s+as\s+/i)[0]?.trim().split(/\s+/)[0] ?? ''
      if (/^[A-Za-z_]\w*$/.test(raw) && raw !== 'function' && raw !== 'const') names.push(`${prefix}\\${raw}`)
    }
  }
  const single = /use\s+(?:function\s+|const\s+)?\\?([A-Za-z_][\w\\]*)\s*(?:as\s+[A-Za-z_]\w*)?\s*;/g
  while ((m = single.exec(src)) !== null) names.push(m[1])
  return names
}

function stemCandidates(short: string, ctx: RepoContext): string[] {
  return (ctx.stems.get(short.toLowerCase()) ?? []).filter(p => p.endsWith('.php'))
}

export function detectPhp(path: string, body: string, ctx: RepoContext): DetectorResult {
  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  const maps = psr4Maps(ctx)
  const src = stripComments(body)
  const fromDir = dirname(path)

  const requireRe = /(?:require|include)(?:_once)?\s*(__DIR__\s*\.\s*)?(['"])([^'"]+\.php)\2/g
  let m: RegExpExecArray | null
  while ((m = requireRe.exec(src)) !== null) {
    const rel = m[3]
    const hit = (m[1] ? joinPath(fromDir, rel) : null) ?? joinPath(fromDir, rel) ?? (ctx.paths.has(rel) ? rel : null)
    if (hit && ctx.paths.has(hit)) {
      refs.add(hit)
      continue
    }
    const short = basename(rel).replace(/\.php$/, '')
    const candidates = stemCandidates(short, ctx)
    if (candidates.length > 0) unresolved.push({ specifier: rel, candidates })
  }

  const consider = (fqcn: string, loose: boolean) => {
    const hits = resolveClass(fqcn, maps, ctx)
    if (hits.length > 0) {
      hits.forEach(h => refs.add(h))
      return
    }
    if (!loose) return
    const short = fqcn.split('\\').pop() ?? fqcn
    const candidates = stemCandidates(short, ctx)
    if (candidates.length > 0) unresolved.push({ specifier: fqcn, candidates })
  }

  for (const name of phpUses(body)) consider(name, true)

  const fqcnRe = /(?<![\w\\])\\?([A-Z][A-Za-z0-9]*(?:\\[A-Z][A-Za-z0-9]*)+)/g
  while ((m = fqcnRe.exec(src)) !== null) {
    if (!m[1].includes('\\')) continue
    consider(m[1], false)
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const phpDetector: ReferenceDetector = {
  id: 'php',
  language: 'PHP',
  scans: path => path.endsWith('.php'),
  covers: path => path.endsWith('.php'),
  detect: detectPhp,
}
