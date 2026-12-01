/**
 * Story demos that exist only as fixtures — not real GitHub repositories.
 * "View on GitHub" must not link to a 404 for these.
 */
const SYNTHETIC_DEMOS = new Set(['codebase-crypt/haunted-checkout'])

export function isSyntheticDemo(owner: string, repo: string): boolean {
  return SYNTHETIC_DEMOS.has(`${owner}/${repo}`)
}

/** Encode each path segment for a GitHub blob URL. */
export function encodeGitHubPath(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/')
}

/**
 * Browser blob URLs need a real branch/tag/SHA — `HEAD` 404s on github.com
 * even though raw.githubusercontent.com accepts it. Prefer `main` (fixtures +
 * most public repos); callers can pass a known default branch when available.
 */
export function githubFileUrl(
  owner: string,
  repo: string,
  path: string,
  branch = 'main',
): string | null {
  if (isSyntheticDemo(owner, repo)) return null
  if (!owner || !repo || !path) return null
  const encoded = encodeGitHubPath(path)
  if (!encoded) return null
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodeURIComponent(branch)}/${encoded}`
}
