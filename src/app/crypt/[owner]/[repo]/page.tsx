import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CryptExplorer } from '@/components/CryptExplorer'
import { DemoCryptCards } from '@/components/DemoCryptCards'
import { ErrorCard } from '@/components/ErrorCard'
import { LiveCrypt } from '@/components/LiveCrypt'
import { isValidRepoRef } from '@/lib/crypt-params'
import { DEMO_REPOS, getFixture } from '@/lib/fixtures'

type Params = PageProps<'/crypt/[owner]/[repo]'>['params']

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

// params are read inside <Suspense> so the route keeps an instant static shell.
export default function CryptPage({ params }: PageProps<'/crypt/[owner]/[repo]'>) {
  return (
    <Suspense fallback={<CryptShell />}>
      <Crypt params={params} />
    </Suspense>
  )
}

async function Crypt({ params }: { params: Params }) {
  const { owner, repo } = await params

  if (!isValidRepoRef(owner, repo)) {
    return <ErrorCard kind="not_found" owner={owner} repo={repo} demos={<DemoCryptCards />} />
  }

  const fixture = getFixture(owner, repo)
  if (fixture) return <CryptExplorer data={fixture} />

  return <LiveCrypt owner={owner} repo={repo} demos={<DemoCryptCards />} />
}

function CryptShell() {
  return (
    <main className="halloween-sky flex min-h-screen items-center justify-center">
      <p role="status" className="shimmer font-mono text-sm">
        Opening the crypt…
      </p>
    </main>
  )
}
