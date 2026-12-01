import type { EntityFilter } from '@/lib/filter'
import { siteUrl } from '@/lib/site'

const FILTERS: EntityFilter[] = ['all', 'ghost', 'cursed-relic', 'tombstone']

export function parseEntityFilter(value: string | null | undefined): EntityFilter {
  if (!value) return 'all'
  return FILTERS.includes(value as EntityFilter) ? (value as EntityFilter) : 'all'
}

/** Build a shareable crypt deep link with optional file + filter. */
export function cryptDeepLink(
  owner: string,
  repo: string,
  opts: { file?: string | null; filter?: EntityFilter | null } = {},
): string {
  const path = `/crypt/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  const sp = new URLSearchParams()
  if (opts.filter && opts.filter !== 'all') sp.set('filter', opts.filter)
  if (opts.file) sp.set('file', opts.file)
  const q = sp.toString()
  return q ? `${path}?${q}` : path
}

/**
 * Absolute deep link for clipboard sharing.
 * On the client, always use the current origin — `siteUrl()` falls back to
 * localhost when NEXT_PUBLIC_SITE_URL is unset, which broke deployed copies.
 */
export function absoluteCryptDeepLink(
  owner: string,
  repo: string,
  opts: { file?: string | null; filter?: EntityFilter | null } = {},
): string {
  const path = cryptDeepLink(owner, repo, opts)
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`
  }
  return `${siteUrl()}${path}`
}
