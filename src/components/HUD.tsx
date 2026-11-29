'use client'

import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { countByType, type EntityFilter } from '@/lib/filter'
import { GRADES } from '@/lib/grades'
import type { CryptData } from '@/types'

interface HUDProps {
  data: CryptData
  filter: EntityFilter
  onFilterChange: (f: EntityFilter) => void
  query: string
  onQueryChange: (q: string) => void
}

const PILLS: { value: EntityFilter; label: string; dot: string }[] = [
  { value: 'all', label: 'All', dot: 'bg-bone' },
  { value: 'ghost', label: 'Ghosts', dot: 'bg-ghost' },
  { value: 'cursed-relic', label: 'Cursed Relics', dot: 'bg-cursed' },
  { value: 'tombstone', label: 'Tombstones', dot: 'bg-tomb' },
]

export function HUD({ data, filter, onFilterChange, query, onQueryChange }: HUDProps) {
  const counts = useMemo(() => countByType(data.nodes), [data.nodes])
  const grade = GRADES[data.hauntingGrade]

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-bone/20 bg-stone/90 px-4 py-3 text-bone shadow-lg backdrop-blur-sm">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="font-mono text-sm break-all">
          {data.owner}/{data.repo}
        </span>
        <Badge className={grade.className}>{grade.label}</Badge>
        {data.truncated && (
          <Badge
            className="text-bone/80"
            title="This repository was capped at its 120 largest source files."
          >
            Top 120 files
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
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              onClick={() => onFilterChange(p.value)}
            >
              <span aria-hidden className={`size-2.5 rounded-full ring-1 ring-obsidian/60 ${p.dot}`} />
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
            className="absolute inset-y-0 right-1 my-auto flex size-6 items-center justify-center rounded text-bone hover:bg-bone/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ghost"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}
