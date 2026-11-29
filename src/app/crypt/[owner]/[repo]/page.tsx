import type { Metadata } from 'next'
import { CryptExplorer } from '@/components/CryptExplorer'
import { DemoCryptCards } from '@/components/DemoCryptCards'
import { ErrorCard } from '@/components/ErrorCard'
import { LiveCrypt } from '@/components/LiveCrypt'
import { isValidRepoRef } from '@/lib/crypt-params'
import { DEMO_REPOS, getFixture } from '@/lib/fixtures'

export function generateStaticParams() {
  return DEMO_REPOS.map(({ owner, repo }) => ({ owner, repo }))
}

export async function generateMetadata({
  params,
}: PageProps<'/crypt/[owner]/[repo]'>): Promise<Metadata> {
  const { owner, repo } = await params
  return {
    title: `${owner}/${repo} — Codebase Crypt`,
    alternates: {
      canonical: `/crypt/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    },
  }
}

export default async function CryptPage({ params }: PageProps<'/crypt/[owner]/[repo]'>) {
  const { owner, repo } = await params

  if (!isValidRepoRef(owner, repo)) {
    return <ErrorCard kind="not_found" owner={owner} repo={repo} demos={<DemoCryptCards />} />
  }

  const fixture = getFixture(owner, repo)
  if (fixture) return <CryptExplorer data={fixture} />

  return <LiveCrypt owner={owner} repo={repo} demos={<DemoCryptCards />} />
}
