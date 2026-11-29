const SEGMENT = /^[A-Za-z0-9_.-]+$/

/** Parses `https://github.com/owner/repo[/...]`, `github.com/owner/repo`, or `owner/repo`. */
export function parseGitHubUrl(input: string): { owner: string; repo: string } | null {
  let s = input.trim()
  if (!s) return null
  const m = s.match(/^(?:https?:\/\/)?(?:www\.)?([^/\s]+)\/(.*)$/i)
  if (m && /^github\.com$/i.test(m[1])) {
    s = m[2]
  } else if (/^(?:https?:\/\/)/i.test(s) || /^[^/\s]+\.[a-z]{2,}\//i.test(s)) {
    return null // other host
  }
  const [owner, rawRepo] = s.split('/')
  if (!owner || !rawRepo) return null
  const repo = rawRepo.split(/[?#]/)[0].replace(/\.git$/i, '')
  if (!repo || repo === '.' || repo === '..') return null
  if (!SEGMENT.test(owner) || !SEGMENT.test(repo)) return null
  return { owner, repo }
}
