import type { MetadataRoute } from 'next'
import { DEMO_REPOS } from '@/lib/fixtures'
import { siteUrl } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  const now = new Date()
  return [
    { url: base, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...DEMO_REPOS.map(({ owner, repo }) => ({
      url: `${base}/crypt/${owner}/${repo}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
