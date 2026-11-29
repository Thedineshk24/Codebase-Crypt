'use client'

import * as React from 'react'
import { Dialog } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/** Right-side sheet built on the native dialog. */
function Sheet({
  open,
  onClose,
  label,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={label}
      className={cn('inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l border-bone/10 bg-raised surface-highlight', className)}
    >
      {children}
    </Dialog>
  )
}

export { Sheet }
