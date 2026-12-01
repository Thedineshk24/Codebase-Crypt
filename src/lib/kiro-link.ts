import type { ExorciseSpec } from '@/lib/exorcise-fallback'

const PATH_KEY = 'codebase-crypt:kiro-root'

/** Desktop OSes that ship the Kiro IDE. The URL scheme is the same; the path text is not. */
export type KiroDesktop = 'macos' | 'windows' | 'linux'

export function detectKiroDesktop(input?: { userAgent?: string; platform?: string }): KiroDesktop {
  const blob = `${input?.platform ?? ''} ${input?.userAgent ?? ''}`.toLowerCase()
  if (blob.includes('win')) return 'windows'
  if (blob.includes('mac') || blob.includes('iphone') || blob.includes('ipad')) return 'macos'
  return 'linux'
}

export function kiroRootPlaceholder(os: KiroDesktop): string {
  if (os === 'windows') return 'C:\\Users\\you\\repo'
  if (os === 'linux') return '/home/you/repo'
  return '/Users/you/repo'
}

function unquote(raw: string): string {
  const t = raw.trim()
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim()
  }
  return t
}

/**
 * Absolute path Kiro can open: macOS/Linux (`/Users`, `/home`, `/Volumes`),
 * Windows drives (`C:\` or `C:/`), UNC (`\\server\share`), or a `file://` URL.
 */
export function normalizeAbsolute(input: string): string | null {
  let raw = unquote(input)
  if (!raw) return null

  if (/^file:/i.test(raw)) {
    try {
      const url = new URL(raw)
      raw = decodeURIComponent(url.pathname)
      if (/^\/[A-Za-z]:\//.test(raw)) raw = raw.slice(1)
    } catch {
      return null
    }
  }

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return null

  const slashed = raw.replace(/\\/g, '/')
  if (slashed.startsWith('//') && slashed.length > 2) return slashed.replace(/\/+$/, '')
  if (/^[A-Za-z]:\//.test(slashed)) return slashed.replace(/\/+$/, '')
  if (slashed.startsWith('/') && slashed.length > 1) return slashed.replace(/\/+$/, '')
  return null
}

function encodeKiroPath(normalized: string): string {
  return normalized
    .split('/')
    .map((seg) => (seg === '' || /^[A-Za-z]:$/.test(seg) ? seg : encodeURIComponent(seg)))
    .join('/')
}

/** Kiro IDE registers `kiro://` on macOS, Windows, and Linux and opens an existing local file. */
export function kiroOpenFileUrl(absolutePath: string): string | null {
  const normalized = normalizeAbsolute(absolutePath)
  if (!normalized) return null
  const encoded = encodeKiroPath(normalized)
  return encoded.startsWith('/') ? `kiro://file${encoded}` : `kiro://file/${encoded}`
}

export function isAbsolutePath(path: string): boolean {
  return normalizeAbsolute(path) !== null
}

/** Join an absolute repo root with spec-relative segments. */
export function joinAbsolute(root: string, ...parts: string[]): string | null {
  const normalized = normalizeAbsolute(root)
  if (!normalized) return null
  const typed = unquote(root)
  const windows = /^[A-Za-z]:[\\/]/.test(typed) || typed.startsWith('\\\\')
  if (!windows) return [normalized, ...parts].join('/')
  const base = typed.replace(/[\\/]+$/, '')
  return [base, ...parts].join('\\')
}

export function specFolder(slug: string): string {
  return `.kiro/specs/exorcise-${slug}`
}

export function loadKiroRoot(): string {
  try {
    return localStorage.getItem(PATH_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveKiroRoot(path: string): void {
  try {
    localStorage.setItem(PATH_KEY, path)
  } catch {
    // private mode
  }
}

type Writable = { write(data: string): Promise<void>; close(): Promise<void> }

/** Minimal slice of the File System Access API we write through. */
export interface SpecDirHandle {
  getDirectoryHandle(name: string, options: { create: boolean }): Promise<SpecDirHandle>
  getFileHandle(name: string, options: { create: boolean }): Promise<{
    createWritable(): Promise<Writable>
  }>
}

/** Write requirements.md, design.md, and tasks.md under `.kiro/specs/exorcise-<slug>/`. */
export async function writeSpecBundle(root: SpecDirHandle, slug: string, spec: ExorciseSpec): Promise<string> {
  const kiro = await root.getDirectoryHandle('.kiro', { create: true })
  const specs = await kiro.getDirectoryHandle('specs', { create: true })
  const dir = await specs.getDirectoryHandle(`exorcise-${slug}`, { create: true })
  const files: [string, string][] = [
    ['requirements.md', spec.requirements],
    ['design.md', spec.design],
    ['tasks.md', spec.tasks],
  ]
  for (const [name, body] of files) {
    const file = await dir.getFileHandle(name, { create: true })
    const writable = await file.createWritable()
    await writable.write(body)
    await writable.close()
  }
  return specFolder(slug)
}

export function canPickDirectory(): boolean {
  return typeof window !== 'undefined' && typeof picker() === 'function'
}

function picker():
  | ((options?: { mode?: 'read' | 'readwrite'; id?: string }) => Promise<SpecDirHandle>)
  | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as Window & {
    showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite'; id?: string }) => Promise<SpecDirHandle>
  }).showDirectoryPicker
}

/** User-gesture folder picker. Throws AbortError when the user cancels. */
export function pickWorkspaceDirectory(): Promise<SpecDirHandle> {
  const pick = picker()
  if (!pick) return Promise.reject(new Error('unsupported'))
  return pick({ mode: 'readwrite', id: 'codebase-crypt-kiro' })
}
