/** Canonical site URL for metadata, sitemap, and OG tags (server-side). */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/\/$/, '')}`
  }
  // Preview / branch deploys — still better than localhost for absolute links.
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`
  }
  return 'http://localhost:3000'
}

export const SITE_NAME = 'Codebase Crypt'
export const SITE_TAGLINE =
  'Summon any public GitHub repository as a haunted crypt: Ghosts, Cursed Relics, and Tombstones that map real maintenance debt.'
