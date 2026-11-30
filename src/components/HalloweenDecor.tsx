/** Decorative Halloween brand marks for the landing (not map data). */

export function HalloweenMoon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={className} fill="none">
      <circle cx="60" cy="60" r="36" fill="var(--color-bone)" opacity="0.92" />
      <circle cx="74" cy="52" r="30" fill="var(--color-void)" />
      <circle cx="48" cy="58" r="3" fill="var(--color-ash)" opacity="0.35" />
      <circle cx="56" cy="72" r="2" fill="var(--color-ash)" opacity="0.3" />
    </svg>
  )
}

export function HalloweenBat({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 32" className={className} fill="currentColor">
      <path d="M32 18c-2-6-6-10-10-12 4 4 5 8 4 12-4-2-9-2-14-1 5 2 8 5 10 9 2-3 5-5 10-5s8 2 10 5c2-4 5-7 10-9-5-1-10-1-14 1-1-4 0-8 4-12-4 2-8 6-10 12z" />
    </svg>
  )
}

export function HalloweenPumpkin({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className} fill="none">
      <ellipse cx="24" cy="28" rx="16" ry="14" fill="var(--color-candle)" />
      <ellipse cx="16" cy="28" rx="8" ry="13" fill="var(--color-ember)" opacity="0.35" />
      <ellipse cx="32" cy="28" rx="8" ry="13" fill="var(--color-ember)" opacity="0.35" />
      <path d="M24 14v6" stroke="var(--color-moss)" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 26l4 3 2-5 2 5 4-3" stroke="var(--color-void)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M17 34h14" stroke="var(--color-void)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function HalloweenGate({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 120" className={className} fill="none">
      <path
        d="M20 110 V50 Q20 20 50 20 H150 Q180 20 180 50 V110"
        stroke="var(--color-candle)"
        strokeOpacity="0.45"
        strokeWidth="3"
      />
      <path d="M100 20 V110" stroke="var(--color-bone)" strokeOpacity="0.2" strokeWidth="2" />
      <circle cx="88" cy="72" r="3" fill="var(--color-candle)" />
      <circle cx="112" cy="72" r="3" fill="var(--color-candle)" />
      <path d="M40 110 H160" stroke="var(--color-moss)" strokeOpacity="0.5" strokeWidth="4" />
    </svg>
  )
}
