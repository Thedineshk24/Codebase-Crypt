'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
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
      <CryptMap data={data} highlightedIds={highlightedIds} onNodeClick={setSelected} />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start gap-2 p-3">
        <Link
          href="/"
          className="pointer-events-auto rounded-md border border-candle/20 bg-stone/90 px-2 py-1 text-sm text-ash transition-colors duration-150 ease-[ease] hover:border-candle/40 hover:text-candle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          ← Crypt gates
        </Link>
        <div className="pointer-events-auto w-full">
          <HUD
            data={data}
            filter={filter}
            onFilterChange={setFilter}
            query={query}
            onQueryChange={setQuery}
          />
        </div>
      </div>
      <InspectorDrawer
        owner={data.owner}
        repo={data.repo}
        node={selected}
        onClose={() => setSelected(null)}
      />
    </main>
  )
}
