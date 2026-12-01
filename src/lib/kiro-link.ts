import type { ExorciseSpec } from '@/lib/exorcise-fallback'

const PATH_KEY = 'codebase-crypt:kiro-root'

/** Kiro IDE registers `kiro://` and opens an existing local file. It cannot receive file contents in the URL. */
export function kiroOpenFileUrl(absolutePath: string): string | null {
  const raw = absolutePath.trim()
  if (!raw || /^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return null

  const unix = raw.replace(/\\/g, '/')
  if (/^[A-Za-z]:\//.test(unix)) return `kiro://file/${unix}`
  if (unix.startsWith('/')) return `kiro://file${unix}`
  return null
}

export function isAbsolutePath(path: string): boolean {
  const p = path.trim()
  return p.startsWith('/') || /^[A-Za-z]:[\\/]/.test(p)
}

/** Join an absolute repo root with spec-relative segments, keeping the root's slash style. */
export function joinAbsolute(root: string, ...parts: string[]): string | null {
  const trimmed = root.trim()
  if (!isAbsolutePath(trimmed)) return null
  const sep = trimmed.includes('\\') && !trimmed.includes('/') ? '\\' : '/'
  const base = trimmed.replace(/[\\/]+$/, '')
  return [base, ...parts].join(sep)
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
