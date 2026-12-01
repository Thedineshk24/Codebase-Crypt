import Link from 'next/link'
import { HalloweenPumpkin } from '@/components/HalloweenDecor'

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-bone/10 bg-void/70 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-bone transition-colors duration-150 hover:text-candle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          <HalloweenPumpkin className="size-6 sm:size-7" />
          <span className="type-display text-lg tracking-tight sm:text-2xl">Codebase Crypt</span>
        </Link>
        <nav
          aria-label="Page"
          className="ml-auto min-w-0 flex-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex w-max min-w-full items-center justify-end gap-0.5 text-sm sm:gap-1">
            <a
              href="#hauntings"
              className="shrink-0 rounded-md px-1.5 py-2 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle sm:px-3"
            >
              Hauntings
            </a>
            <a
              href="#ritual"
              className="shrink-0 rounded-md px-1.5 py-2 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle sm:px-3"
            >
              Ritual
            </a>
            <a
              href="#demos"
              className="shrink-0 rounded-md px-1.5 py-2 text-ash transition-colors duration-150 hover:bg-raised hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle sm:px-3"
            >
              Demos
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}
