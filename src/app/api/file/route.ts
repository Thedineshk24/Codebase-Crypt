import { NextRequest } from 'next/server'
import { fetchRawFile, parseFile } from '@/lib/raw-file'

const CACHE = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=300' }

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

  const content = await fetchRawFile(owner, repo, path)
  // 404 (not zeros) so the inspector keeps map metrics instead of wiping LOC/TODOs.
  if (content === null) {
    return Response.json(
      { error: 'not_found', message: 'File not found in repository' },
      { status: 404, headers: CACHE },
    )
  }
  return Response.json(parseFile(content), { headers: CACHE })
}
