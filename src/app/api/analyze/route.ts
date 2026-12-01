import { NextRequest, NextResponse } from 'next/server'
import { fetchFileTree, fetchCommitHistory } from '@/lib/github'
import { normalize, scoreFile, classifyFile, computeHauntingGrade } from '@/lib/scoring'
import { buildCommitSeance, unavailableSeance } from '@/lib/seance'
import { fetchRawFile } from '@/lib/raw-file'
import { scanReferences } from '@/lib/refs'
import type { CryptNode, CryptData } from '@/types'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const owner = searchParams.get('owner')
  const repo = searchParams.get('repo')

  if (!owner || !repo) {
    return NextResponse.json(
      { error: 'bad_request', message: 'Missing required query params: owner, repo' },
      { status: 400 }
    )
  }

  // Fetch file tree
  let fileTree: Awaited<ReturnType<typeof fetchFileTree>>
  try {
    fileTree = await fetchFileTree(owner, repo)
  } catch (err: unknown) {
    const e = err as { type: string; message?: string }
    if (e?.type === 'not_found') {
      return NextResponse.json(
        { error: 'not_found', message: 'Repository not found or is private' },
        { status: 404 }
      )
    }
    if (e?.type === 'rate_limited') {
      return NextResponse.json(
        { error: 'rate_limited', message: 'GitHub API rate limit exceeded. Add a GITHUB_TOKEN to your environment.' },
        { status: 403 }
      )
    }
    return NextResponse.json(
      { error: 'error', message: e?.message ?? 'Unknown error fetching file tree' },
      { status: 500 }
    )
  }

  const { files, truncated, allPaths, treeTruncated } = fileTree
  const paths = files.map(f => f.path)

  // Fetch commit history
  // Commit history (GitHub API) and the reference scan (raw.githubusercontent.com) run in parallel
  const [commitMap, scan] = await Promise.all([
    fetchCommitHistory(owner, repo, paths),
    scanReferences({
      allPaths,
      displayedPaths: paths,
      treeTruncated,
      fetchBody: (p, signal) => fetchRawFile(owner, repo, p, signal),
    }),
  ])

  const infos = files.map(f => commitMap.get(f.path) ?? { commits90d: 0, daysSinceLastEdit: 0 })
  const historyAvailable = infos.every(i => i.historyAvailable !== false)

  // Without per-file history, churn/age are unknown: use 0 so size alone drives the score
  // and no file is classified as ghost (requires ageNorm >= 0.7).
  const churnNorms = historyAvailable ? normalize(infos.map(i => i.commits90d)) : infos.map(() => 0)
  const ageNorms = historyAvailable ? normalize(infos.map(i => i.daysSinceLastEdit)) : infos.map(() => 0)
  const sizeNorms = normalize(files.map(f => f.sizeBytes))

  // Build nodes
  const seanceFiles: Parameters<typeof buildCommitSeance>[0] = []
  const nodes: CryptNode[] = files.map((file, idx) => {
    const { commits90d, daysSinceLastEdit, commitDates } = infos[idx]

    const churnNorm = churnNorms[idx]
    const ageNorm = ageNorms[idx]
    const sizeNorm = sizeNorms[idx]

    // todoCount is not available from static analysis here — default 0
    const todoCount: number = 0

    const score = scoreFile({ churnNorm, ageNorm, sizeNorm, todoCount })
    const inboundRefs = scan.inboundRefs.get(file.path) ?? 0
    const ghostEligible = scan.ghostEligible.get(file.path) ?? false
    const type = classifyFile({
      score, churnNorm, ageNorm, commits90d, todoCount, path: file.path, inboundRefs, ghostEligible,
    })

    // Build reasons
    const reasons: string[] = []
    if (type === 'ghost') reasons.push('No file imports this')
    if (!historyAvailable) {
      reasons.push('Commit history unavailable (no GITHUB_TOKEN)')
    } else {
      if (commits90d === 0) reasons.push('0 commits in 90 days')
      else if (churnNorm >= 0.6) reasons.push(`High churn: ${commits90d} commits`)
      if (daysSinceLastEdit > 180) reasons.push(`Last edited ${daysSinceLastEdit} days ago`)
    }
    if (sizeNorm >= 0.8) reasons.push(`Large file: ${file.sizeBytes} bytes`)
    if (todoCount > 0) reasons.push(`${todoCount} TODO comment${todoCount === 1 ? '' : 's'}`)

    // Derive directory from path
    const lastSlash = file.path.lastIndexOf('/')
    const directory = lastSlash >= 0 ? file.path.slice(0, lastSlash) : '.'

    const id = String(idx)
    seanceFiles.push({
      id,
      path: file.path,
      sizeBytes: file.sizeBytes,
      todoCount,
      inboundRefs,
      ghostEligible,
      commitDates: commitDates ?? [],
      presentScore: score,
      presentType: type,
    })

    return {
      id,
      path: file.path,
      metrics: {
        path: file.path,
        sizeBytes: file.sizeBytes,
        commits90d,
        daysSinceLastEdit,
        inboundRefs,
      },
      score,
      type,
      reasons,
      directory,
    }
  })

  const hauntingGrade = computeHauntingGrade(nodes)
  const seance = historyAvailable
    ? buildCommitSeance(seanceFiles, hauntingGrade)
    : unavailableSeance(
        'Séance needs per-file commit dates. Add a GITHUB_TOKEN and summon again.',
      )

  const cryptData: CryptData = {
    owner,
    repo,
    nodes,
    hauntingGrade,
    truncated,
    analyzedAt: Date.now(),
    ghostDetection: scan.ghostDetection,
    seance,
  }

  return NextResponse.json(cryptData, {
    headers: {
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=300',
    },
  })
}
