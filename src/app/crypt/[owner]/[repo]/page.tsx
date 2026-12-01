import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CryptExplorer } from '@/components/CryptExplorer'
import { DemoCryptCards } from '@/components/DemoCryptCards'
import { ErrorCard } from '@/components/ErrorCard'
import { LiveCrypt } from '@/components/LiveCrypt'
import { isValidRepoRef } from '@/lib/crypt-params'
import { parseEntityFilter } from '@/lib/crypt-url'
import { DEMO_REPOS, getFixture } from '@/lib/fixtures'
import { GRADES } from '@/lib/grades'
import { countByType } from '@/lib/filter'
import { SITE_NAME } from '@/lib/site'

type Params = PageProps<'/crypt/[owner]/[repo]'>['params']
type SearchParams = PageProps<'/crypt/[owner]/[repo]'>['searchParams']

export function generateStaticParams() {
  return DEMO_REPOS.map(({ owner, repo }) => ({ owner, repo }))
}

export async function generateMetadata({
  params,
}: PageProps<'/crypt/[owner]/[repo]'>): Promise<Metadata> {
  const { owner, repo } = await params
  const fixture = getFixture(owner, repo)
  const grade = fixture ? GRADES[fixture.hauntingGrade].label : null
  const counts = fixture ? countByType(fixture.nodes) : null
  const title = grade ? `${owner}/${repo} — ${grade}` : `${owner}/${repo}`
  const description = counts
    ? `${owner}/${repo} Crypt (${grade}): ${counts.ghost} Ghosts, ${counts['cursed-relic']} Cursed Relics, ${counts.tombstone} Tombstones.`
    : `Explore ${owner}/${repo} as a haunted crypt on ${SITE_NAME}.`

  return {
    title,
    description,
    alternates: {
      canonical: `/crypt/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      type: 'website',
      url: `/crypt/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
    },
  }
}

export default function CryptPage({
  params,
  searchParams,
}: PageProps<'/crypt/[owner]/[repo]'>) {
  return (
    <Suspense fallback={<CryptShell />}>
      <Crypt params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Crypt({
  params,
  searchParams,
}: {
  params: Params
  searchParams: SearchParams
}) {
  const { owner, repo } = await params
  const sp = await searchParams
  const initialFile = typeof sp.file === 'string' ? sp.file : null
  const initialFilter = parseEntityFilter(typeof sp.filter === 'string' ? sp.filter : null)

  if (!isValidRepoRef(owner, repo)) {
    return <ErrorCard kind="not_found" owner={owner} repo={repo} demos={<DemoCryptCards />} />
  }

  const fixture = getFixture(owner, repo)
  if (fixture) {
    return (
      <CryptExplorer
        key={`${owner}/${repo}`}
        data={fixture}
        initialFile={initialFile}
        initialFilter={initialFilter}
      />
    )
  }

  return (
    <LiveCrypt
      owner={owner}
      repo={repo}
      demos={<DemoCryptCards />}
      initialFile={initialFile}
      initialFilter={initialFilter}
    />
  )
}

function CryptShell() {
  return (
    <main className="halloween-sky flex min-h-screen items-center justify-center px-4">
      <div className="rounded-2xl border border-candle/25 bg-stone px-8 py-10 text-center pumpkin-glow-sm surface-highlight">
        <p role="status" className="shimmer font-mono text-sm">
          Opening the crypt…
        </p>
      </div>
    </main>
  )
}
