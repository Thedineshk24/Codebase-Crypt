import { parseJsonc } from './jsonc'
import { basename, dirname, joinPath, stem } from './paths'
import type {
  AliasConfig,
  DetectorResult,
  PathAlias,
  ReferenceDetector,
  RepoContext,
  UnresolvedRef,
  WorkspacePackage,
} from './types'

/** Files the JS/TS detector reads for imports. Vue/Svelte/Astro import JS, so they are read too. */
const SCAN_RE = /\.(?:[cm]?[jt]s|[jt]sx|vue|svelte|astro)$/
/** Files whose inbound references the JS/TS detector sees completely. */
const COVER_RE = /\.(?:[cm]?[jt]s|[jt]sx)$/
const JS_FAMILY_RE = /\.(?:[cm]?[jt]s|[jt]sx|vue|svelte|astro|json)$/

/** Extensions tried, in order, when a specifier omits one. */
export const JS_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts', '.d.ts', '.json', '.vue', '.svelte']
/** TS ESM style: `import './a.js'` may name `a.ts`. */
const EXT_SWAPS: Record<string, string[]> = {
  '.js': ['.ts', '.tsx'],
  '.jsx': ['.tsx'],
  '.mjs': ['.mts'],
  '.cjs': ['.cts'],
}

interface FileIndex {
  paths: ReadonlySet<string>
  dirs: ReadonlySet<string>
  /** package.json dir → `main` (relative to that dir) */
  mainByDir: ReadonlyMap<string, string>
}

/**
 * Resolves a repo-relative base path the way Node/TypeScript bundler resolution does:
 * exact file, swapped TS extension, added extension, directory package.json `main`, index file.
 */
export function resolveJsPath(base: string, idx: FileIndex, depth = 0): string | null {
  if (idx.paths.has(base)) return base
  const dot = base.lastIndexOf('.')
  if (dot > base.lastIndexOf('/')) {
    const swaps = EXT_SWAPS[base.slice(dot)]
    if (swaps) {
      for (const ext of swaps) {
        const p = base.slice(0, dot) + ext
        if (idx.paths.has(p)) return p
      }
    }
  }
  for (const ext of JS_EXTENSIONS) {
    if (idx.paths.has(base + ext)) return base + ext
  }
  if (idx.dirs.has(base)) {
    const main = idx.mainByDir.get(base)
    if (main && depth === 0) {
      const target = joinPath(base, main)
      if (target !== null && target !== base) {
        const hit = resolveJsPath(target, idx, 1)
        if (hit) return hit
      }
    }
    const prefix = base ? base + '/index' : 'index'
    for (const ext of JS_EXTENSIONS) {
      if (idx.paths.has(prefix + ext)) return prefix + ext
    }
  }
  return null
}

function nearestBy<T extends { dir: string }>(items: readonly T[], fromDir: string): T[] {
  // Nearest ancestor first, then the rest, so a miss in the nearest config can still hit.
  const ancestors = items
    .filter(c => c.dir === '' || fromDir === c.dir || fromDir.startsWith(c.dir + '/'))
    .sort((a, b) => b.dir.length - a.dir.length)
  const rest = items.filter(c => !ancestors.includes(c))
  return [...ancestors, ...rest]
}

function matchPattern(pattern: string, spec: string): string | null {
  const star = pattern.indexOf('*')
  if (star < 0) return pattern === spec ? '' : null
  const pre = pattern.slice(0, star)
  const post = pattern.slice(star + 1)
  if (spec.length >= pre.length + post.length && spec.startsWith(pre) && spec.endsWith(post)) {
    return spec.slice(pre.length, spec.length - post.length)
  }
  return null
}

function packageNameOf(spec: string): { name: string; sub: string } {
  const parts = spec.split('/')
  const n = spec.startsWith('@') ? 2 : 1
  return { name: parts.slice(0, n).join('/'), sub: parts.slice(n).join('/') }
}

const NODE_BUILTIN_RE = /^(?:node:|bun:|deno:|https?:|data:|virtual:|\$)/

/** Repo JS files whose name matches the last segment of a specifier. */
function stemCandidates(spec: string, ctx: RepoContext): string[] {
  const segs = spec.split('/').filter(s => s && s !== '.' && s !== '..')
  let last = segs.pop() ?? ''
  if (last === 'index' && segs.length) last = segs.pop() ?? ''
  const key = stem(last).toLowerCase()
  if (!key) return []
  return (ctx.stems.get(key) ?? []).filter(p => JS_FAMILY_RE.test(p))
}

function prefixCandidates(prefixPath: string, ctx: RepoContext): string[] {
  const out: string[] = []
  for (const p of ctx.paths) if (p.startsWith(prefixPath) && JS_FAMILY_RE.test(p)) out.push(p)
  return out
}

type Resolution = { kind: 'file'; path: string } | { kind: 'external' } | { kind: 'unresolved'; candidates: string[] }

function resolveSpecifier(raw: string, fromPath: string, ctx: RepoContext, idx: FileIndex): Resolution {
  // Strip loader prefixes (`raw-loader!./x`) and query/hash suffixes (`./x.svg?url`).
  const spec = raw.slice(raw.lastIndexOf('!') + 1).replace(/[?#].*$/, '')
  if (!spec || NODE_BUILTIN_RE.test(spec)) return { kind: 'external' }
  const fromDir = dirname(fromPath)

  if (spec === '.' || spec === '..' || spec.startsWith('./') || spec.startsWith('../') || spec.startsWith('/')) {
    const base = spec.startsWith('/') ? joinPath('', spec) : joinPath(fromDir, spec)
    if (base === null) return { kind: 'external' } // outside the repository
    const hit = resolveJsPath(base, idx)
    return hit ? { kind: 'file', path: hit } : { kind: 'unresolved', candidates: stemCandidates(spec, ctx) }
  }

  // tsconfig/jsconfig `paths`, then `baseUrl`
  let aliasMatched = false
  for (const cfg of nearestBy(ctx.aliasConfigs, fromDir)) {
    for (const alias of cfg.paths) {
      const star = matchPattern(alias.pattern, spec)
      if (star === null) continue
      aliasMatched = true
      for (const target of alias.targets) {
        const base = joinPath('', target.replace('*', star))
        const hit = base === null ? null : resolveJsPath(base, idx)
        if (hit) return { kind: 'file', path: hit }
      }
    }
    if (cfg.baseUrl !== null) {
      const base = joinPath(cfg.baseUrl, spec)
      const hit = base === null ? null : resolveJsPath(base, idx)
      if (hit) return { kind: 'file', path: hit }
    }
  }

  // package.json `imports` (#internal)
  if (spec.startsWith('#')) {
    for (const pkg of nearestBy(ctx.packages, fromDir)) {
      for (const alias of pkg.imports) {
        const star = matchPattern(alias.pattern, spec)
        if (star === null) continue
        for (const target of alias.targets) {
          const base = joinPath(pkg.dir, target.replace('*', star))
          const hit = base === null ? null : resolveJsPath(base, idx)
          if (hit) return { kind: 'file', path: hit }
        }
      }
    }
    return { kind: 'unresolved', candidates: stemCandidates(spec, ctx) }
  }

  // Workspace packages (monorepos): `pkg` or `pkg/sub/path`
  const { name, sub } = packageNameOf(spec)
  const pkg = ctx.packages.find(p => p.name === name)
  if (pkg) {
    const base = sub ? joinPath(pkg.dir, sub) : pkg.dir
    const hit = base === null ? null : resolveJsPath(base, idx)
    if (hit) return { kind: 'file', path: hit }
    if (sub) {
      const viaSrc = joinPath(pkg.dir, 'src/' + sub)
      const hit2 = viaSrc === null ? null : resolveJsPath(viaSrc, idx)
      if (hit2) return { kind: 'file', path: hit2 }
    }
    return { kind: 'unresolved', candidates: stemCandidates(spec, ctx) }
  }

  // Common unconfigured alias prefixes cannot be npm packages.
  if (aliasMatched || spec.startsWith('@/') || spec.startsWith('~')) {
    return { kind: 'unresolved', candidates: stemCandidates(spec, ctx) }
  }
  return { kind: 'external' } // bare package specifier
}

const STRING = String.raw`(['"])([^'"\n]+)\1`
/** `… from 'x'` covers import … from, export … from, and `import type`. */
const FROM_RE = new RegExp(String.raw`\bfrom\s*` + STRING, 'g')
/** Side-effect `import 'x'` */
const BARE_IMPORT_RE = new RegExp(String.raw`\bimport\s*` + STRING, 'g')
/** `require('x')`, `require.resolve('x')`, `import('x')`, `import x = require('x')` */
const CALL_RE = new RegExp(String.raw`\b(?:require(?:\.resolve)?|import)\s*\(\s*` + STRING + String.raw`\s*[,)]`, 'g')
const CALL_TEMPLATE_RE = /\b(?:require(?:\.resolve)?|import)\s*\(\s*`([^`$]*)`\s*[,)]/g
/** Dynamic prefix: import(`./locales/${x}`) or require('./plugins/' + name) */
const CALL_PREFIX_RE = /\b(?:require|import)\s*\(\s*(?:`([^`$]*)\$\{|(['"])([^'"\n]*)\2\s*\+)/g
/** Any other relative string literal: jest.mock('./x'), new URL('./w.js', …), new Worker('./w.js') */
const RELATIVE_LITERAL_RE = /(['"`])(\.{1,2}\/[^'"`\s$]*)\1/g

function collect(re: RegExp, body: string, group: number, into: Set<string>) {
  re.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(body)) !== null) into.add(m[group])
}

function makeIndex(ctx: RepoContext): FileIndex {
  const mainByDir = new Map<string, string>()
  for (const p of ctx.packages) if (p.main) mainByDir.set(p.dir, p.main)
  return { paths: ctx.paths, dirs: ctx.dirs, mainByDir }
}

const indexCache = new WeakMap<RepoContext, FileIndex>()
function indexFor(ctx: RepoContext): FileIndex {
  let idx = indexCache.get(ctx)
  if (!idx) {
    idx = makeIndex(ctx)
    indexCache.set(ctx, idx)
  }
  return idx
}

export function detectJs(path: string, body: string, ctx: RepoContext): DetectorResult {
  const idx = indexFor(ctx)
  const specs = new Set<string>()
  collect(FROM_RE, body, 2, specs)
  collect(BARE_IMPORT_RE, body, 2, specs)
  collect(CALL_RE, body, 2, specs)
  collect(CALL_TEMPLATE_RE, body, 1, specs)

  const refs = new Set<string>()
  const unresolved: UnresolvedRef[] = []
  for (const spec of specs) {
    const r = resolveSpecifier(spec, path, ctx, idx)
    if (r.kind === 'file') refs.add(r.path)
    else if (r.kind === 'unresolved') unresolved.push({ specifier: spec, candidates: r.candidates })
  }

  // Dynamic imports with a static prefix may load any file under it.
  CALL_PREFIX_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = CALL_PREFIX_RE.exec(body)) !== null) {
    const prefix = m[1] ?? m[3] ?? ''
    if (!prefix.startsWith('.')) continue
    const keepSlash = prefix.endsWith('/')
    const joined = joinPath(dirname(path), prefix)
    if (joined === null) continue
    const prefixPath = joined && keepSlash ? joined + '/' : joined
    unresolved.push({ specifier: prefix + '${…}', candidates: prefixCandidates(prefixPath, ctx) })
  }

  // Relative string literals that name a real file count as references; misses are ignored.
  const literals = new Set<string>()
  collect(RELATIVE_LITERAL_RE, body, 2, literals)
  for (const lit of literals) {
    if (specs.has(lit)) continue
    const base = joinPath(dirname(path), lit.replace(/[?#].*$/, ''))
    const hit = base === null ? null : resolveJsPath(base, idx)
    if (hit) refs.add(hit)
  }

  refs.delete(path)
  return { refs: [...refs], unresolved }
}

export const jsDetector: ReferenceDetector = {
  id: 'js',
  language: 'JavaScript/TypeScript',
  scans: path => SCAN_RE.test(path),
  covers: path => COVER_RE.test(path),
  detect: detectJs,
}

// ---------------------------------------------------------------------------
// Repo context from config files
// ---------------------------------------------------------------------------

const ALIAS_CONFIG_RE = /(?:^|\/)(?:tsconfig|jsconfig)(?:\.[\w-]+)?\.json$/

export function isAliasConfigPath(path: string): boolean {
  return ALIAS_CONFIG_RE.test(path)
}

interface RawCompilerOptions {
  baseUrl?: unknown
  paths?: unknown
}

/**
 * Reads tsconfig/jsconfig `baseUrl` and `paths`, following relative `extends` between
 * fetched configs. Targets are made repo-relative. Only tsconfig.json/jsconfig.json files
 * become entries; tsconfig.base.json and friends contribute through `extends`.
 */
export function parseAliasConfigs(configBodies: ReadonlyMap<string, string>): AliasConfig[] {
  const parsed = new Map<string, { extends?: unknown; compilerOptions?: RawCompilerOptions }>()
  for (const [path, body] of configBodies) {
    if (!isAliasConfigPath(path)) continue
    const json = parseJsonc(body)
    if (json && typeof json === 'object') parsed.set(path, json as never)
  }

  const resolveOptions = (path: string, seen: Set<string>): { baseUrl: string | null; paths: PathAlias[] | null } => {
    const cfg = parsed.get(path)
    if (!cfg || seen.has(path)) return { baseUrl: null, paths: null }
    seen.add(path)
    const dir = dirname(path)
    let inherited: { baseUrl: string | null; paths: PathAlias[] | null } = { baseUrl: null, paths: null }
    const ext = typeof cfg.extends === 'string' ? [cfg.extends] : Array.isArray(cfg.extends) ? cfg.extends : []
    for (const e of ext) {
      if (typeof e !== 'string' || !e.startsWith('.')) continue
      let target = joinPath(dir, e)
      if (target !== null && !target.endsWith('.json')) target += '.json'
      if (target === null) continue
      const parent = resolveOptions(target, seen)
      inherited = {
        baseUrl: parent.baseUrl ?? inherited.baseUrl,
        paths: parent.paths ?? inherited.paths,
      }
    }
    const opts = cfg.compilerOptions ?? {}
    const baseUrl = typeof opts.baseUrl === 'string' ? joinPath(dir, opts.baseUrl) : inherited.baseUrl
    let paths = inherited.paths
    if (opts.paths && typeof opts.paths === 'object') {
      // `paths` targets are relative to baseUrl when set, else to the config's own dir.
      const root = baseUrl ?? dir
      paths = Object.entries(opts.paths as Record<string, unknown>).map(([pattern, targets]) => ({
        pattern,
        targets: (Array.isArray(targets) ? targets : [])
          .filter((t): t is string => typeof t === 'string')
          .map(t => joinPath(root, t))
          .filter((t): t is string => t !== null),
      }))
    }
    return { baseUrl, paths }
  }

  const out: AliasConfig[] = []
  for (const path of parsed.keys()) {
    if (!/(?:^|\/)(?:tsconfig|jsconfig)\.json$/.test(path)) continue
    const { baseUrl, paths } = resolveOptions(path, new Set())
    out.push({ dir: dirname(path), baseUrl, paths: paths ?? [] })
  }
  return out
}

function collectStrings(value: unknown, into: string[]) {
  if (typeof value === 'string') into.push(value)
  else if (Array.isArray(value)) value.forEach(v => collectStrings(v, into))
  else if (value && typeof value === 'object') Object.values(value).forEach(v => collectStrings(v, into))
}

/** Path-looking tokens in an npm script: `node scripts/build.js && tsx src/cli.ts` */
function scriptTokens(script: string): string[] {
  return script
    .split(/[\s;&|()=]+/)
    .map(t => t.replace(/^['"]|['"]$/g, ''))
    .filter(t => t.includes('/') || /\.[cm]?[jt]sx?$/.test(t))
    .filter(t => !t.startsWith('-') && !t.includes('*') && !/^https?:/.test(t))
}

/** Parses every fetched package.json into workspace packages with their named entry files. */
export function parsePackages(
  configBodies: ReadonlyMap<string, string>,
  paths: ReadonlySet<string>,
  dirs: ReadonlySet<string>,
): WorkspacePackage[] {
  const raw: Array<{ dir: string; json: Record<string, unknown> }> = []
  for (const [path, body] of configBodies) {
    if (basename(path) !== 'package.json') continue
    const json = parseJsonc(body)
    if (json && typeof json === 'object' && !Array.isArray(json)) raw.push({ dir: dirname(path), json: json as Record<string, unknown> })
  }
  const mainByDir = new Map<string, string>()
  for (const { dir, json } of raw) if (typeof json.main === 'string') mainByDir.set(dir, json.main)
  const idx: FileIndex = { paths, dirs, mainByDir }

  return raw.map(({ dir, json }) => {
    const named: string[] = []
    for (const field of ['main', 'module', 'browser', 'types', 'typings', 'bin', 'exports', 'svelte', 'source']) {
      collectStrings(json[field], named)
    }
    if (json.scripts && typeof json.scripts === 'object') {
      for (const s of Object.values(json.scripts as Record<string, unknown>)) {
        if (typeof s === 'string') named.push(...scriptTokens(s))
      }
    }
    const entries = new Set<string>()
    for (const n of named) {
      if (n.includes('*')) {
        // exports patterns like "./*": "./src/*.js" expose every file under the prefix
        const prefix = joinPath(dir, n.slice(0, n.indexOf('*')))
        if (prefix !== null) for (const p of paths) if (p.startsWith(prefix)) entries.add(p)
        continue
      }
      const base = joinPath(dir, n)
      const hit = base === null ? null : resolveJsPath(base, idx)
      if (hit) entries.add(hit)
    }
    const imports: PathAlias[] = []
    if (json.imports && typeof json.imports === 'object') {
      for (const [pattern, target] of Object.entries(json.imports as Record<string, unknown>)) {
        const targets: string[] = []
        collectStrings(target, targets)
        imports.push({ pattern, targets: targets.filter(t => t.startsWith('.')) })
      }
    }
    return {
      dir,
      name: typeof json.name === 'string' ? json.name : null,
      main: typeof json.main === 'string' ? json.main : null,
      entries: [...entries],
      imports,
    }
  })
}
