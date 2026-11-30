import Link from 'next/link'

/** Decorative product-as-hero crypt mock (static; opens the Express demo). */
export function HeroCryptPreview() {
  const chambers = [
    {
      name: 'lib',
      files: [
        { name: 'router.ts', kind: 'cursed' as const, score: 86 },
        { name: 'cache.ts', kind: 'tomb' as const, score: 41 },
        { name: 'util.ts', kind: 'ok' as const, score: 8 },
      ],
    },
    {
      name: 'legacy',
      files: [
        { name: 'sync.js', kind: 'ghost' as const, score: 72 },
        { name: 'compat.js', kind: 'tomb' as const, score: 38 },
      ],
    },
  ]

  const border = {
    cursed: 'border-ember crypt-glow crypt-glow-ember',
    ghost: 'border-spectral crypt-glow crypt-glow-spectral',
    tomb: 'border-moss crypt-node-tombstone',
    ok: 'border-bone/10',
  }

  return (
    <Link
      href="/crypt/expressjs/express"
      aria-label="Open expressjs/express demo crypt"
      className="group relative mx-auto mt-10 block w-full max-w-3xl overflow-hidden rounded-2xl border border-candle/20 bg-void/50 p-4 text-left pumpkin-glow-md transition-[border-color] duration-150 hover:border-candle/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle sm:p-6"
    >
      <div aria-hidden className="halloween-fog absolute inset-0 opacity-60" />
      <div className="relative z-10 mb-3 flex items-center justify-between gap-3">
        <p className="font-mono text-xs tracking-[0.14em] text-ash uppercase">Live preview · expressjs/express</p>
        <span className="text-sm text-candle opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          Enter crypt →
        </span>
      </div>
      <div className="relative z-10 grid gap-3 sm:grid-cols-2">
        {chambers.map((c) => (
          <div key={c.name} className="rounded-xl border border-candle/15 bg-stone/90">
            <div className="flex h-8 items-center border-b border-candle/10 px-3 font-mono text-[10px] tracking-[0.14em] text-ash uppercase">
              <span className="mr-2 size-1.5 rounded-full bg-candle/70" />
              {c.name}
            </div>
            <ul className="grid grid-cols-1 gap-2 p-3">
              {c.files.map((f) => (
                <li
                  key={f.name}
                  className={`rounded-md border-2 bg-raised px-3 py-2 font-mono text-xs text-bone ${border[f.kind]}`}
                  style={{ ['--glow-strength' as string]: String(f.score / 100) }}
                >
                  <div className="flex justify-between gap-2">
                    <span>{f.name}</span>
                    <span className="text-ash">{f.score}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Link>
  )
}
