import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-12 w-full rounded-md border border-bone/20 bg-void/60 px-3 py-2 text-base text-bone placeholder:text-ash/80 focus-visible:border-candle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle/70 disabled:opacity-50 aria-invalid:border-ember/60 aria-invalid:ring-ember/40 max-md:text-[16px]',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
