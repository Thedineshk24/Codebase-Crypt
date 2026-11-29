'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Thin wrapper over the native <dialog>. showModal() provides Escape handling,
 * focus trapping, inert background and a ::backdrop. Focus is restored to the
 * previously focused element on close.
 */
function Dialog({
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
  const ref = React.useRef<HTMLDialogElement>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const onCloseRef = React.useRef(onClose)
  React.useEffect(() => {
    onCloseRef.current = onClose
  })

  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Fires for Escape, form[method=dialog], and programmatic close().
  const handleClose = () => {
    const el = returnFocus.current
    returnFocus.current = null
    if (el && el.isConnected) el.focus()
    if (open) onCloseRef.current()
  }

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={handleClose}
      onClick={e => {
        // Clicks on the backdrop target the dialog element itself.
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      className={cn('fixed bg-transparent p-0 text-bone backdrop:bg-black/70', className)}
    >
      {children}
    </dialog>
  )
}

export { Dialog }
