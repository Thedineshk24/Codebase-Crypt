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

const PILLS: { value: EntityFilter; label: string; dot: string }[] = [
  { value: 'all', label: 'All', dot: 'bg-bone' },
  { value: 'ghost', label: 'Ghosts', dot: 'bg-spectral' },
  { value: 'cursed-relic', label: 'Cursed Relics', dot: 'bg-ember' },
  { value: 'tombstone', label: 'Tombstones', dot: 'bg-moss' },
]

export function HUD({ data, filter, onFilterChange, query, onQueryChange }: HUDProps) {
  const counts = useMemo(() => countByType(data.nodes), [data.nodes])
  const grade = GRADES[data.hauntingGrade]

  const ghostNotice = ghostDetectionNotice(data.ghostDetection)
  return (
    <div className="pumpkin-glow-sm overflow-hidden rounded-2xl border border-candle/25 bg-stone/95 text-bone backdrop-blur-0 surface-highlight">
      <div aria-hidden className="haunt-stripe h-1 w-full opacity-70" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-mono text-sm break-all text-bone">
            {data.owner}/{data.repo}
          </span>
          <span className={`type-display text-2xl ${grade.className}`}>{grade.label}</span>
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

        <div role="group" aria-label="Filter by entity type" className="flex flex-wrap gap-2">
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
                    ? 'border-candle/70 bg-raised text-bone hover:border-candle/70'
                    : 'text-ash hover:text-bone'
                }
                onClick={() => onFilterChange(p.value)}
              >
                <span aria-hidden className={`size-2.5 rounded-full ring-1 ring-void/60 ${p.dot}`} />
                {p.label}
                <span className="font-mono text-xs">{count}</span>
              </Button>
            )
          })}
        </div>

        <div className="relative w-full sm:ml-auto sm:w-64">
          <Input
            type="text"
            aria-label="Search files"
            placeholder="Search files"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query !== '') {
                e.preventDefault()
                onQueryChange('')
              }
            }}
            className="h-8 pr-8 font-mono text-sm"
          />
          {query !== '' && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onQueryChange('')}
              className="absolute inset-y-0 right-1 my-auto flex size-6 items-center justify-center rounded text-ash hover:bg-bone/10 hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
