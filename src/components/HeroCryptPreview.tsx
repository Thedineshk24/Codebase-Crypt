import Link from 'next/link'
import { getFixture } from '@/lib/fixtures'
import { GRADES } from '@/lib/grades'
import { countByType } from '@/lib/filter'

const FEATURED = { owner: 'codebase-crypt', repo: 'haunted-checkout' } as const

/**
 * Product-as-hero: a real demo Crypt (fixture-driven) sits behind the summon slab.
 * Static HTML keeps LCP light — clicking opens the live interactive Crypt.
 */
export function HeroCryptPreview() {
  const data = getFixture(FEATURED.owner, FEATURED.repo)
  if (!data) return null

  const grade = GRADES[data.hauntingGrade]
  const counts = countByType(data.nodes)
  const byDir = new Map<string, typeof data.nodes>()
  for (const n of data.nodes) {
    const list = byDir.get(n.directory) ?? []
    list.push(n)
    byDir.set(n.directory, list)
  }
  const chambers = [...byDir.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 4)
    .map(([name, nodes]) => ({
      name,
      files: [...nodes]
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((n) => ({
          name: n.path.split('/').pop() ?? n.path,
          type: n.type,
          score: n.score,
        })),
    }))

  const border: Record<string, string> = {
    'cursed-relic': 'border-ember crypt-glow crypt-glow-ember',
    ghost: 'border-spectral crypt-glow crypt-glow-spectral',
    tombstone: 'border-moss crypt-node-tombstone',
    healthy: 'border-bone/10',
  }

  return (
    <Link
      href={`/crypt/${FEATURED.owner}/${FEATURED.repo}?file=src%2Fcheckout.ts&filter=cursed-relic`}
      aria-label={`Open ${FEATURED.owner}/${FEATURED.repo} demo crypt`}
      className="group relative mx-auto mt-10 block w-full max-w-4xl overflow-hidden rounded-2xl border border-candle/25 bg-void/40 text-left pumpkin-glow-md transition-[border-color] duration-150 hover:border-candle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
    >
      <div aria-hidden className="halloween-fog absolute inset-0 opacity-50" />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-bone/10 bg-stone/80 px-4 py-3 sm:px-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.14em] text-candle uppercase">
            Featured story crypt
          </p>
          <p className="font-mono text-sm text-bone">
            {FEATURED.owner}/{FEATURED.repo}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className={`type-display text-2xl ${grade.className}`}>{grade.label}</span>
          <span className="font-mono text-xs text-spectral">{counts.ghost} ghosts</span>
          <span className="font-mono text-xs text-ember">{counts['cursed-relic']} relics</span>
          <span className="font-mono text-xs text-moss">{counts.tombstone} tombs</span>
        </div>
      </div>
      <div className="relative z-10 grid gap-3 p-4 opacity-90 sm:grid-cols-2 sm:p-5">
        {chambers.map((c) => (
          <div key={c.name} className="rounded-xl border border-candle/15 bg-stone/85">
            <div className="flex h-8 items-center border-b border-candle/10 px-3 font-mono text-[10px] tracking-[0.14em] text-ash uppercase">
              <span className="mr-2 size-1.5 rounded-full bg-candle/70" />
              {c.name}
            </div>
            <ul className="grid gap-2 p-3">
              {c.files.map((f) => (
                <li
                  key={f.name}
                  className={`rounded-md border-2 bg-raised px-3 py-2 font-mono text-xs text-bone ${border[f.type]}`}
                  style={{ ['--glow-strength' as string]: String(f.score / 100) }}
                >
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{f.name}</span>
                    <span className="text-ash">{f.score}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="relative z-10 border-t border-bone/10 bg-stone/70 px-4 py-3 text-sm text-candle sm:px-5">
        Click to enter — opens on <span className="font-mono">checkout.ts</span> (Cursed Relic) →
      </p>
    </Link>
  )
}
