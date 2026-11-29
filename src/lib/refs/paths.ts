/** Posix path helpers for repo-relative paths ('' is the repo root). Pure. */

export function dirname(path: string): string {
  const i = path.lastIndexOf('/')
  return i >= 0 ? path.slice(0, i) : ''
}

export function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/** Filename without its last extension: `src/a.test.ts` → `a.test` */
export function stem(path: string): string {
  const base = basename(path)
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(0, dot) : base
}

/**
 * Joins `dir` and a relative path, resolving `.` and `..`.
 * Returns null when the result would leave the repository.
 */
export function joinPath(dir: string, rel: string): string | null {
  const out: string[] = dir ? dir.split('/') : []
  for (const seg of rel.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (out.length === 0) return null
      out.pop()
    } else {
      out.push(seg)
    }
  }
  return out.join('/')
}

/** Every directory that contains a blob, including '' for the root. */
export function collectDirs(paths: Iterable<string>): Set<string> {
  const dirs = new Set<string>([''])
  for (const p of paths) {
    let d = dirname(p)
    while (d && !dirs.has(d)) {
      dirs.add(d)
      d = dirname(d)
    }
  }
  return dirs
}

/** Lower-cased stem → paths. `pkg/__init__.py` is also indexed under `pkg`. */
export function indexStems(paths: Iterable<string>): Map<string, string[]> {
  const stems = new Map<string, string[]>()
  const add = (key: string, path: string) => {
    const list = stems.get(key)
    if (list) list.push(path)
    else stems.set(key, [path])
  }
  for (const p of paths) {
    const s = stem(p).toLowerCase()
    add(s, p)
    if (s === '__init__' || s === 'index') {
      const parent = basename(dirname(p)).toLowerCase()
      if (parent) add(parent, p)
    }
  }
  return stems
}
