import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Artifact({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex max-h-[80vh] w-full flex-col overflow-hidden rounded-2xl border border-candle/25 bg-raised pumpkin-glow-sm surface-highlight', className)}
      {...props}
    />
  )
}

function ArtifactHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex items-center justify-between gap-3 border-b border-bone/10 px-5 py-4', className)} {...props} />
  )
}

function ArtifactTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('type-display truncate text-2xl text-bone', className)} {...props} />
}

function ArtifactDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('mt-1 text-xs text-ash', className)} {...props} />
}

function ArtifactActions({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex shrink-0 items-center gap-1', className)} {...props} />
}

/** Icon button with an accessible name and a native tooltip. */
function ArtifactAction({
  label,
  icon: Icon,
  className,
  children,
  ...props
}: React.ComponentProps<'button'> & { label: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-11 items-center gap-1.5 rounded-md px-2 text-xs text-ash transition-transform duration-150 ease-out active:scale-[0.97] hover:bg-bone/10 hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle sm:h-8',
        className,
      )}
      {...props}
    >
      {Icon && <Icon className="size-4" />}
      {children}
    </button>
  )
}

function ArtifactClose({ className, label = 'Close', ...props }: React.ComponentProps<'button'> & { label?: string }) {
  return (
    <ArtifactAction label={label} icon={X} className={cn('w-11 justify-center px-0 sm:w-8', className)} {...props} />
  )
}

function ArtifactContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('min-h-0 flex-1 overflow-auto p-4', className)} {...props} />
}

export {
  Artifact,
  ArtifactHeader,
  ArtifactTitle,
  ArtifactDescription,
  ArtifactActions,
  ArtifactAction,
  ArtifactClose,
  ArtifactContent,
}
