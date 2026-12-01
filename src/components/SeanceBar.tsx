'use client'

import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GRADES } from '@/lib/grades'
import type { WorsenedHaunting } from '@/lib/seance'
import type { HauntingGrade, Seance } from '@/types'

const RANK: Record<HauntingGrade, number> = {
  sanctified: 0,
  restless: 1,
  haunted: 2,
  cursed: 3,
}

export function SeanceBar({
  seance,
  index,
  playing,
  worsened,
  onIndex,
  onTogglePlay,
  onShowWorsened,
}: {
  seance: Seance
  index: number
  playing: boolean
  worsened: WorsenedHaunting | null
  onIndex: (index: number) => void
  onTogglePlay: () => void
  onShowWorsened: () => void
}) {
  if (seance.kind === 'unavailable' || seance.frames.length < 2) {
    return (
      <p className="pointer-events-auto max-w-xl rounded-xl border border-bone/10 bg-stone/95 px-3 py-2 text-xs text-ash surface-highlight">
        {seance.note}
      </p>
    )
  }

  const frame = seance.frames[Math.max(0, Math.min(index, seance.frames.length - 1))]
  const grade = GRADES[frame.hauntingGrade]
  const last = seance.frames.length - 1

  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-candle/25 bg-stone/95 px-3 py-2 text-bone surface-highlight">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-mono text-[10px] tracking-[0.14em] text-candle uppercase">Séance</p>
        <span className={`type-display text-xl ${grade.className}`}>{grade.label}</span>
        <span className="font-mono text-xs text-ash" aria-live="polite">
          {frame.label}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {worsened && (
            <Button size="sm" variant="outline" onClick={onShowWorsened}>
              What worsened
              <span className="font-mono text-xs">+{worsened.delta}</span>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            aria-pressed={playing}
            aria-label={playing ? 'Pause séance' : 'Play séance'}
            onClick={onTogglePlay}
          >
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </Button>
        </div>
      </div>
      <label className="mt-2 flex items-center gap-3">
        <span className="sr-only">Séance moment</span>
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={Math.min(index, last)}
          aria-valuetext={frame.label}
          onChange={(e) => onIndex(Number(e.target.value))}
          className="h-1 w-full cursor-pointer accent-candle"
        />
      </label>
      <GradeSpark frames={seance.frames.map((f) => f.hauntingGrade)} index={index} />
      <p className="mt-1 text-[11px] leading-snug text-ash">{seance.note}</p>
    </div>
  )
}

function GradeSpark({ frames, index }: { frames: HauntingGrade[]; index: number }) {
  const w = 120
  const h = 28
  const pad = 4
  const step = frames.length > 1 ? (w - pad * 2) / (frames.length - 1) : 0
  const y = (g: HauntingGrade) => h - pad - (RANK[g] / 3) * (h - pad * 2)
  const points = frames.map((g, i) => `${pad + i * step},${y(g)}`).join(' ')
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className="mt-1 h-7 w-28">
      <polyline
        fill="none"
        stroke="var(--color-ash)"
        strokeWidth="1.5"
        points={points}
      />
      {frames.map((g, i) => (
        <circle
          key={i}
          cx={pad + i * step}
          cy={y(g)}
          r={i === index ? 3.5 : 2}
          fill={i === index ? 'var(--color-candle)' : 'var(--color-bone)'}
        />
      ))}
    </svg>
  )
}
