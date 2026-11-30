'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { HalloweenPumpkin } from '@/components/HalloweenDecor'
import { CryptMap } from '@/components/CryptMap'
import { HUD } from '@/components/HUD'
import { InspectorDrawer } from '@/components/InspectorDrawer'
import { matchNodes, type EntityFilter } from '@/lib/filter'
import type { CryptData, CryptNode } from '@/types'

export function CryptExplorer({ data }: { data: CryptData }) {
  const [filter, setFilter] = useState<EntityFilter>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CryptNode | null>(null)

  const highlightedIds = useMemo(
    () => matchNodes(data.nodes, filter, query),
    [data.nodes, filter, query],
  )

  return (
    <main className="relative h-screen w-full overflow-hidden bg-void">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-candle)_8%,transparent),transparent_55%)]"
      />
      <CryptMap data={data} highlightedIds={highlightedIds} onNodeClick={setSelected} />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start gap-2 p-3 sm:p-4">
        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-candle/25 bg-stone/95 px-2.5 py-1.5 text-sm text-ash transition-colors duration-150 ease-[ease] hover:border-candle/50 hover:text-candle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          <HalloweenPumpkin className="size-4" />
          ← Crypt gates
        </Link>
        <div className="pointer-events-auto w-full max-w-[calc(100%-0.5rem)]">
          <HUD
            data={data}
            filter={filter}
            onFilterChange={setFilter}
            query={query}
            onQueryChange={setQuery}
          />
        </div>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded-md border border-bone/10 bg-stone/90 px-2.5 py-1.5 font-mono text-[11px] tracking-wide text-ash uppercase sm:block">
        Light = Haunting · click a file to inspect
      </p>
      <InspectorDrawer
        owner={data.owner}
        repo={data.repo}
        node={selected}
        onClose={() => setSelected(null)}
      />
    </main>
  )
}
