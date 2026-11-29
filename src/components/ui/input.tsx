import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-12 w-full rounded-md border border-bone/20 bg-stone px-3 py-2 text-base text-bone placeholder:text-ash focus-visible:border-candle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle/70 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
