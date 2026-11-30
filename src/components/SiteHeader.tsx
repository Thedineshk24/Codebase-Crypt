import Link from 'next/link'
import { HalloweenPumpkin } from '@/components/HalloweenDecor'

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-bone/10 bg-void/70">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-bone transition-colors duration-150 hover:text-candle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          <HalloweenPumpkin className="size-7" />
          <span className="type-display text-2xl tracking-tight">Codebase Crypt</span>
        </Link>
        <nav aria-label="Page" className="flex items-center gap-1 text-sm">
          <a
            href="#hauntings"
            className="rounded-md px-3 py-1.5 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            Hauntings
          </a>
          <a
            href="#ritual"
            className="rounded-md px-3 py-1.5 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            Ritual
          </a>
          <a
            href="#demos"
            className="rounded-md px-3 py-1.5 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            Demo crypts
          </a>
        </nav>
      </div>
    </header>
  )
}
