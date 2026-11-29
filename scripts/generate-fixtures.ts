import { writeFileSync, mkdirSync } from 'fs'
import { normalize, scoreFile, classifyFile, computeHauntingGrade } from '../src/lib/scoring'
import { scanReferences } from '../src/lib/refs/scan'
import { fetchRawFile } from '../src/lib/raw-file'

// Inline the same logic as the analyze route to avoid Next.js module deps

const GITHUB_TOKEN = process.env.GITHUB_TOKEN

const EXCLUDED_PATHS = ['node_modules/', 'vendor/', '.git/', 'dist/', 'build/', 'out/', '.next/', 'coverage/', '__pycache__/']
const BINARY_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot', '.pdf', '.zip', '.tar', '.gz', '.mp4', '.mp3', '.webm', '.min.js', '.min.css', '.lock', '.sum']
const MAX_FILES = 120

async function ghFetch(url: string, options: RequestInit = {}) {
  const headers: Record<string, string> = { 'Accept': 'application/vnd.github+json', ...(options.headers as Record<string, string> ?? {}) }
  if (GITHUB_TOKEN) headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`
  const res = await fetch(url, { ...options, headers })
  return res
}

async function fetchFileTree(owner: string, repo: string) {
  const res = await ghFetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`)
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${owner}/${repo}`)
  const data = await res.json() as { tree: Array<{ path: string, type: string, size?: number }>, truncated?: boolean }
  const files = data.tree
    .filter(f => f.type === 'blob')
    .filter(f => !EXCLUDED_PATHS.some(p => f.path.includes(p)))
    .filter(f => !BINARY_EXTENSIONS.some(ext => f.path.endsWith(ext)))
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
    .slice(0, MAX_FILES)
    .map(f => ({ path: f.path, sizeBytes: f.size ?? 0 }))
  const truncated = data.tree.filter(f => f.type === 'blob').length > MAX_FILES
  const allPaths = data.tree.filter(f => f.type === 'blob').map(f => f.path)
  return { files, truncated, allPaths, treeTruncated: data.truncated === true }
}

async function fetchCommitHistory(owner: string, repo: string, paths: string[]) {
  const result: Record<string, { commits90d: number, daysSinceLastEdit: number }> = {}
  const now = Date.now()
  const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000)

  if (GITHUB_TOKEN) {
    // GraphQL batching — 40 files per request
    const chunks: string[][] = []
    for (let i = 0; i < paths.length; i += 40) chunks.push(paths.slice(i, i + 40))
    
    for (const chunk of chunks) {
      const aliases = chunk.map((path, i) => {
        const safePath = path.replace(/\\/g, '/').replace(/"/g, '\\"')
        return `f${i}: object(expression: "HEAD") { ... on Commit { history(first: 20, path: "${safePath}") { totalCount nodes { committedDate } } } }`
      }).join('\n')
      
      const query = `query { repository(owner: "${owner}", name: "${repo}") { ${aliases} } }`
      
      const res = await ghFetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      })
      
      if (res.ok) {
        const json = await res.json() as { data?: { repository: Record<string, { history: { totalCount: number, nodes: Array<{ committedDate: string }> } } | null> } }
        const repo_data = json.data?.repository
        if (repo_data) {
          chunk.forEach((path, i) => {
            const history = repo_data[`f${i}`]?.history
            if (history) {
              const recentCommits = history.nodes.filter(n => new Date(n.committedDate) > ninetyDaysAgo).length
              const lastEdit = history.nodes[0]?.committedDate
              const daysSince = lastEdit ? Math.floor((now - new Date(lastEdit).getTime()) / (1000 * 60 * 60 * 24)) : 365
              result[path] = { commits90d: recentCommits, daysSinceLastEdit: daysSince }
            } else {
              result[path] = { commits90d: 0, daysSinceLastEdit: 365 }
            }
          })
        }
      }
      // Small delay to avoid secondary rate limits
      await new Promise(r => setTimeout(r, 200))
    }
  } else {
    // REST fallback
    const res = await ghFetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=100`)
    let daysSince = 30
    if (res.ok) {
      const commits = await res.json() as Array<{ commit: { author: { date: string } } }>
      if (commits.length > 0) {
        daysSince = Math.floor((now - new Date(commits[0].commit.author.date).getTime()) / (1000 * 60 * 60 * 24))
      }
    }
    for (const path of paths) {
      result[path] = { commits90d: 1, daysSinceLastEdit: daysSince }
    }
  }
  
  return result
}

async function generateFixture(owner: string, repo: string) {
  console.log(`\nGenerating fixture for ${owner}/${repo}...`)
  
  const { files, truncated, allPaths, treeTruncated } = await fetchFileTree(owner, repo)
  console.log(`  Found ${files.length} files (truncated: ${truncated})`)
  
  const paths = files.map(f => f.path)
  const [history, scan] = await Promise.all([
    fetchCommitHistory(owner, repo, paths),
    scanReferences({ allPaths, displayedPaths: paths, treeTruncated, fetchBody: (p, signal) => fetchRawFile(owner, repo, p, signal), deadlineMs: 120_000 }),
  ])
  console.log(`  Fetched commit history; reference scan: ${JSON.stringify(scan.ghostDetection)}`)
  
  const commits90dValues = files.map(f => history[f.path]?.commits90d ?? 0)
  const ageValues = files.map(f => history[f.path]?.daysSinceLastEdit ?? 365)
  const sizeValues = files.map(f => f.sizeBytes)
  
  const churnNorms = normalize(commits90dValues)
  const ageNorms = normalize(ageValues)
  const sizeNorms = normalize(sizeValues)
  
  const nodes = files.map((f, i) => {
    const score = scoreFile({ churnNorm: churnNorms[i], ageNorm: ageNorms[i], sizeNorm: sizeNorms[i], todoCount: 0 })
    const inboundRefs = scan.inboundRefs.get(f.path) ?? 0
    const ghostEligible = scan.ghostEligible.get(f.path) ?? false
    const type = classifyFile({ score, churnNorm: churnNorms[i], ageNorm: ageNorms[i], commits90d: commits90dValues[i], todoCount: 0, path: f.path, inboundRefs, ghostEligible })
    const directory = f.path.includes('/') ? f.path.split('/')[0] : '(root)'
    
    const reasons: string[] = []
    if (type === 'ghost') reasons.push('No file imports this')
    if (commits90dValues[i] === 0) reasons.push('No commits in 90 days')
    else if (churnNorms[i] >= 0.6) reasons.push(`High churn: ${commits90dValues[i]} commits`)
    if (ageNorms[i] >= 0.7) reasons.push(`Last edited ${ageValues[i]} days ago`)
    if (sizeNorms[i] >= 0.7) reasons.push(`Large file: ${f.sizeBytes} bytes`)
    if (reasons.length === 0) reasons.push('Healthy module')
    
    return {
      id: f.path,
      path: f.path,
      metrics: {
        path: f.path,
        sizeBytes: f.sizeBytes,
        commits90d: commits90dValues[i],
        daysSinceLastEdit: ageValues[i],
        inboundRefs,
      },
      score,
      type,
      reasons,
      directory,
      githubUrl: `https://github.com/${owner}/${repo}/blob/main/${f.path}`,
    }
  })
  
  const hauntingGrade = computeHauntingGrade(nodes)
  
  const counts = { ghost: 0, 'cursed-relic': 0, tombstone: 0, healthy: 0 } as Record<string, number>
  nodes.forEach(n => counts[n.type] = (counts[n.type] ?? 0) + 1)
  console.log(`  Grade: ${hauntingGrade} | ${JSON.stringify(counts)}`)
  
  const fixture = {
    owner,
    repo,
    nodes,
    hauntingGrade,
    truncated,
    analyzedAt: Date.now(),
    ghostDetection: scan.ghostDetection,
  }
  
  mkdirSync('fixtures', { recursive: true })
  const filename = `fixtures/${owner}-${repo}.json`
  writeFileSync(filename, JSON.stringify(fixture, null, 2))
  console.log(`  Written to ${filename}`)
}

async function main() {
  if (!GITHUB_TOKEN) throw new Error('GITHUB_TOKEN required: without it per-file history is unavailable')
  await generateFixture('expressjs', 'express')
  await generateFixture('fastapi', 'fastapi')
  await generateFixture('facebook', 'react')
  console.log('\nAll fixtures generated!')
}

main().catch(console.error)
