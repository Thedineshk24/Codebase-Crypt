import { NextRequest } from 'next/server'

const CACHE = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=300' }

async function fetchRaw(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (res.ok) return res.text()
    return null
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const owner = searchParams.get('owner')
  const repo = searchParams.get('repo')
  const path = searchParams.get('path')

  if (!owner || !repo || !path) {
    return Response.json(
      { error: 'bad_request', message: 'Missing required query params: owner, repo, path' },
      { status: 400 }
    )
  }

  const empty = { loc: 0, todoCount: 0, todoLines: [] as { line: number; text: string }[], imports: [] as string[] }

  // Try HEAD, then main, then master
  const branches = ['HEAD', 'main', 'master']
  let content: string | null = null
  for (const branch of branches) {
    content = await fetchRaw(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`)
    if (content !== null) break
  }

  if (content === null) {
    return Response.json(empty, { headers: CACHE })
  }

  const lines = content.split('\n')

  // loc: non-empty lines
  const loc = lines.filter(l => l.trim().length > 0).length

  // TODO / FIXME detection (case-insensitive)
  const todoLines: { line: number; text: string }[] = []
  for (let i = 0; i < lines.length; i++) {
    if (/todo|fixme/i.test(lines[i])) {
      todoLines.push({ line: i + 1, text: lines[i] })
    }
  }
  const todoCount = todoLines.length

  // imports
  const importSet = new Set<string>()
  const fromRe = /from\s+['"]([^'"]+)['"]/g
  const requireRe = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  const importStrRe = /import\s+['"]([^'"]+)['"]/g

  for (const re of [fromRe, requireRe, importStrRe]) {
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      importSet.add(m[1])
    }
  }
  const imports = Array.from(importSet)

  return Response.json({ loc, todoCount, todoLines, imports }, { headers: CACHE })
}
