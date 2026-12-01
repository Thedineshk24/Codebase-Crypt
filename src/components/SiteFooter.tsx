import Link from 'next/link'
import { HalloweenPumpkin } from '@/components/HalloweenDecor'

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-bone/10 bg-stone/40 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="max-w-md">
          <div className="mb-3 flex items-center gap-2 text-bone">
            <HalloweenPumpkin className="size-6" />
            <span className="type-display text-xl">Codebase Crypt</span>
          </div>
          <p className="text-sm text-ash">
            Every light on the map is a real maintenance signal. Summon a public GitHub repository,
            inspect Hauntings, and Exorcise them into a Kiro spec bundle.
          </p>
          <p className="mt-4 text-sm text-ash">
            Made in love by{' '}
            <a
              href="https://x.com/thedineshk24"
              target="_blank"
              rel="noopener noreferrer"
              className="text-bone underline decoration-bone/30 underline-offset-4 transition-colors duration-150 hover:text-candle hover:decoration-candle focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
            >
              Dinesh Katariya
              <span className="sr-only"> on X</span>
            </a>
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <a
            href="#summon"
            className="rounded-md border border-candle/30 bg-raised px-3 py-2 text-candle transition-colors duration-150 hover:border-candle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            Summon again
          </a>
          <Link
            href="/crypt/expressjs/express"
            className="rounded-md border border-bone/15 px-3 py-2 text-ash transition-colors duration-150 hover:border-bone/30 hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            Open a demo crypt
          </Link>
        </div>
      </div>
    </footer>
  )
}
