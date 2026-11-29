import type { ErrorKind } from '@/components/ErrorCard'

const OWNER = /^[A-Za-z0-9-]+$/
const REPO = /^[A-Za-z0-9._-]+$/

/** GitHub-allowed characters only. Rejects '.' and '..' repo names. */
export function isValidRepoRef(owner: string, repo: string): boolean {
  return OWNER.test(owner) && REPO.test(repo) && repo !== '.' && repo !== '..'
}

/** Maps an /api/analyze HTTP status to the ErrorCard kind. */
export function errorKindForStatus(status: number): ErrorKind {
  if (status === 404) return 'not_found'
  if (status === 403) return 'rate_limited'
  return 'error'
}
