'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HalloweenPumpkin } from '@/components/HalloweenDecor'
import { CryptMap } from '@/components/CryptMap'
import { HUD } from '@/components/HUD'
import { InspectorDrawer } from '@/components/InspectorDrawer'
import { SeanceBar } from '@/components/SeanceBar'
import { cryptDeepLink } from '@/lib/crypt-url'
import { matchNodes, type EntityFilter } from '@/lib/filter'
import { mostWorsened, projectSeance, seanceInsight, unavailableSeance } from '@/lib/seance'
import type { CryptData, CryptNode } from '@/types'

const REVEAL_MS = 1200

export function CryptExplorer({
  data,
  initialFile = null,
  initialFilter = 'all',
}: {
  data: CryptData
  initialFile?: string | null
  initialFilter?: EntityFilter
}) {
  const router = useRouter()
  const [filter, setFilter] = useState<EntityFilter>(initialFilter)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CryptNode | null>(() => {
    if (!initialFile) return null
    return data.nodes.find((n) => n.path === initialFile || n.id === initialFile) ?? null
  })
  const [exorcisedIds, setExorcisedIds] = useState<Set<string>>(() => new Set())
  const seance = data.seance ?? unavailableSeance('Séance was not included in this Summon.')
  const frameCount = seance.frames.length
  const [seanceIndex, setSeanceIndex] = useState(() => Math.max(0, frameCount - 1))
  const [playing, setPlaying] = useState(false)
  const [revealing, setRevealing] = useState(() => {
    if (typeof window === 'undefined') return true
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (!revealing) return
    const t = window.setTimeout(() => setRevealing(false), REVEAL_MS)
    return () => window.clearTimeout(t)
  }, [revealing])

  useEffect(() => {
    if (!playing || frameCount < 2 || seanceIndex >= frameCount - 1) return
    const id = window.setTimeout(() => {
      const next = Math.min(frameCount - 1, seanceIndex + 1)
      setSeanceIndex(next)
      if (next >= frameCount - 1) setPlaying(false)
    }, 800)
    return () => window.clearTimeout(id)
  }, [playing, frameCount, seanceIndex])

  const view = useMemo(() => projectSeance(data, seanceIndex), [data, seanceIndex])
  const worsened = useMemo(() => mostWorsened(seance, data.nodes), [seance, data.nodes])

  // Keep the address bar shareable without scrolling the map.
  useEffect(() => {
    const next = cryptDeepLink(data.owner, data.repo, {
      file: selected?.path ?? null,
      filter,
    })
    if (typeof window === 'undefined') return
    const current = `${window.location.pathname}${window.location.search}`
    if (next === current) return
    router.replace(next, { scroll: false })
  }, [selected, filter, data.owner, data.repo, router])

  // "/" focuses search unless the user is already typing or a dialog is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      document.getElementById('crypt-search')?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const highlightedIds = useMemo(
    () => matchNodes(view.nodes, filter, query),
    [view.nodes, filter, query],
  )

  const selectedView = selected ? view.nodes.find((n) => n.id === selected.id) ?? selected : null
  const insight = selected
    ? seanceInsight(seance, selected.id, { score: selected.score, type: selected.type }, seanceIndex)
    : null

  const showWorsened = useCallback(() => {
    if (!worsened) return
    const node = data.nodes.find((n) => n.id === worsened.id)
    if (node) setSelected(node)
    setPlaying(false)
    setSeanceIndex(frameCount - 1)
  }, [worsened, data.nodes, frameCount])

  const onExorcised = useCallback((nodeId: string) => {
    setExorcisedIds((prev) => {
      if (prev.has(nodeId)) return prev
      const next = new Set(prev)
      next.add(nodeId)
      return next
    })
  }, [])

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-void">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-candle)_8%,transparent),transparent_55%)]"
      />
      <CryptMap
        data={view}
        highlightedIds={highlightedIds}
        selectedId={selected?.id ?? null}
        exorcisedIds={exorcisedIds}
        reveal={revealing}
        onNodeClick={(node) => {
          const present = data.nodes.find((n) => n.id === node.id) ?? node
          setSelected(present)
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4">
        <Link
          href="/"
          className="pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-md border border-candle/25 bg-stone/95 px-2.5 py-1.5 text-sm text-ash transition-colors duration-150 ease-[ease] hover:border-candle/50 hover:text-candle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          <HalloweenPumpkin className="size-4" />
          ← Crypt gates
        </Link>
        <div className="pointer-events-auto w-full max-w-[calc(100%-0.5rem)]">
          <HUD
            data={view}
            filter={filter}
            onFilterChange={setFilter}
            query={query}
            onQueryChange={setQuery}
          />
        </div>
        <SeanceBar
          seance={seance}
          index={seanceIndex}
          playing={playing}
          worsened={worsened}
          onIndex={(i) => {
            setPlaying(false)
            setSeanceIndex(i)
          }}
          onTogglePlay={() => {
            if (frameCount < 2) return
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              setSeanceIndex((i) => (i >= frameCount - 1 ? 0 : i + 1))
              return
            }
            if (seanceIndex >= frameCount - 1) setSeanceIndex(0)
            setPlaying((p) => !p)
          }}
          onShowWorsened={showWorsened}
        />
      </div>
      <p className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-20 z-10 hidden rounded-md border border-bone/10 bg-stone/90 px-2.5 py-1.5 font-mono text-[11px] tracking-wide text-ash uppercase sm:block">
        / search · click a file
      </p>
      <InspectorDrawer
        owner={data.owner}
        repo={data.repo}
        node={selectedView}
        present={selected}
        seanceInsight={insight}
        filter={filter}
        exorcised={selected ? exorcisedIds.has(selected.id) : false}
        onClose={() => setSelected(null)}
        onExorcised={onExorcised}
      />
    </main>
  )
}
