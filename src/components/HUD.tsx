'use client'

import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { countByType, type EntityFilter } from '@/lib/filter'
import { GRADES } from '@/lib/grades'
import type { CryptData } from '@/types'

/** Plain-language HUD notice when Ghost detection could not run fully; null when it did. */
export function ghostDetectionNotice(
  gd: CryptData['ghostDetection'] | undefined,
): { label: string; detail: string } | null {
  if (!gd || gd.status === 'full') return null
  if (gd.status === 'unsupported') {
    return {
      label: `Ghost detection isn't available for ${gd.language} yet`,
      detail: 'No file in this Crypt is marked as a Ghost, because its language has no reference detector.',
    }
  }
  const why =
    gd.reason === 'too_many_files'
      ? `the repository has ${gd.sourceFiles.toLocaleString('en-US')} source files and the scan reads ${gd.scanLimit}`
      : gd.reason === 'tree_truncated'
        ? 'GitHub returned a truncated file tree'
        : 'some files could not be fetched'
  return {
    label: 'Ghost detection limited',
    detail: `No file is marked as a Ghost because ${why}. Import counts are lower bounds.`,
  }
}

interface HUDProps {
  data: CryptData
  filter: EntityFilter
  onFilterChange: (f: EntityFilter) => void
  query: string
  onQueryChange: (q: string) => void
}

const PILLS: { value: EntityFilter; label: string; short: string; dot: string }[] = [
  { value: 'all', label: 'All', short: 'All', dot: 'bg-bone' },
  { value: 'ghost', label: 'Ghosts', short: 'Ghosts', dot: 'bg-spectral' },
  { value: 'cursed-relic', label: 'Cursed Relics', short: 'Relics', dot: 'bg-ember' },
  { value: 'tombstone', label: 'Tombstones', short: 'Tombs', dot: 'bg-moss' },
]

export function HUD({ data, filter, onFilterChange, query, onQueryChange }: HUDProps) {
  const counts = useMemo(() => countByType(data.nodes), [data.nodes])
  const grade = GRADES[data.hauntingGrade]

  const ghostNotice = ghostDetectionNotice(data.ghostDetection)
  return (
    <div className="pumpkin-glow-sm overflow-hidden rounded-2xl border border-candle/25 bg-stone/95 text-bone backdrop-blur-0 surface-highlight">
      <div aria-hidden className="haunt-stripe h-1 w-full opacity-70" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:gap-x-4 sm:px-4 sm:py-3">
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <span className="min-w-0 flex-1 truncate font-mono text-sm text-bone sm:flex-none" title={`${data.owner}/${data.repo}`}>
            {data.owner}/{data.repo}
          </span>
          <span className={`type-display shrink-0 text-2xl ${grade.className}`}>{grade.label}</span>
          {data.truncated && (
            <Badge
              className="text-ash"
              title="This repository was capped at its 120 largest source files."
            >
              Top 120 files
            </Badge>
          )}
          {ghostNotice && (
            <Badge className="max-w-[14rem] truncate text-ash" title={ghostNotice.detail}>
              {ghostNotice.label}
            </Badge>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter by entity type"
          className="flex w-full min-w-0 flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:w-auto sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          {PILLS.map((p) => {
            const active = filter === p.value
            const count = p.value === 'all' ? data.nodes.length : counts[p.value]
            return (
              <Button
                key={p.value}
                size="sm"
                variant="outline"
                aria-pressed={active}
                className={
                  active
                    ? 'h-11 shrink-0 border-candle/70 bg-raised px-2.5 text-bone hover:border-candle/70 sm:h-8 sm:px-3'
                    : 'h-11 shrink-0 px-2.5 text-ash hover:text-bone sm:h-8 sm:px-3'
                }
                onClick={() => onFilterChange(p.value)}
              >
                <span aria-hidden className={`size-2.5 rounded-full ring-1 ring-void/60 ${p.dot}`} />
                <span className="sm:hidden">{p.short}</span>
                <span className="hidden sm:inline">{p.label}</span>
                <span className="font-mono text-xs">{count}</span>
              </Button>
            )
          })}
        </div>

        <div className="relative w-full min-w-0 sm:ml-auto sm:w-56">
          <Input
            id="crypt-search"
            type="text"
            aria-label="Search files"
            placeholder="Search files"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query !== '') {
                e.preventDefault()
                e.stopPropagation()
                onQueryChange('')
              }
            }}
            className="h-10 pr-11 font-mono text-base sm:h-8 sm:text-sm"
          />
          {query !== '' && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onQueryChange('')}
              className="absolute inset-y-0.5 right-0.5 flex w-10 items-center justify-center rounded text-ash hover:bg-bone/10 hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
