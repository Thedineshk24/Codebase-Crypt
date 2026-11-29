export interface ParsedFile {
  loc: number
  todoCount: number
  todoLines: { line: number; text: string }[]
  imports: string[]
}

const BRANCHES = ['HEAD', 'main', 'master']

/** Fetches raw file text from raw.githubusercontent.com, trying HEAD, main, then master. */
export async function fetchRawFile(owner: string, repo: string, path: string, signal?: AbortSignal): Promise<string | null> {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  for (const branch of BRANCHES) {
    try {
      const res = await fetch(
        `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${branch}/${encodedPath}`,
        { signal },
      )
      if (res.ok) return await res.text()
    } catch {
      if (signal?.aborted) return null
      // try next branch
    }
  }
  return null
}

/** Pure parse of file text: non-empty line count, TODO/FIXME lines, and import specifiers. */
export function parseFile(text: string): ParsedFile {
  const lines = text.split('\n')
  const loc = lines.filter(l => l.trim().length > 0).length

  const todoLines: { line: number; text: string }[] = []
  for (let i = 0; i < lines.length; i++) {
    if (/todo|fixme/i.test(lines[i])) todoLines.push({ line: i + 1, text: lines[i] })
  }

  const importSet = new Set<string>()
  const patterns = [
    /from\s+['"]([^'"]+)['"]/g,
    /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /import\s+['"]([^'"]+)['"]/g,
  ]
  for (const re of patterns) {
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) importSet.add(m[1])
  }

  return { loc, todoCount: todoLines.length, todoLines, imports: Array.from(importSet) }
}
