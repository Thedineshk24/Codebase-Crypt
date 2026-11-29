'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

interface TabsCtx {
  value: string
  setValue: (v: string) => void
  baseId: string
}
const Ctx = React.createContext<TabsCtx | null>(null)
function useTabs() {
  const c = React.useContext(Ctx)
  if (!c) throw new Error('Tabs components must be used inside <Tabs>')
  return c
}

function Tabs({
  value,
  onValueChange,
  className,
  children,
}: {
  value: string
  onValueChange: (v: string) => void
  className?: string
  children: React.ReactNode
}) {
  const baseId = React.useId()
  return (
    <Ctx.Provider value={{ value, setValue: onValueChange, baseId }}>
      <div className={className}>{children}</div>
    </Ctx.Provider>
  )
}

function TabsList({ className, onKeyDown, ...props }: React.ComponentProps<'div'>) {
  const { setValue } = useTabs()
  return (
    <div
      role="tablist"
      className={cn('flex gap-1 border-b border-bone/10', className)}
      onKeyDown={e => {
        onKeyDown?.(e)
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
        if (!keys.includes(e.key)) return
        const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'))
        const idx = tabs.indexOf(document.activeElement as HTMLElement)
        if (idx < 0) return
        e.preventDefault()
        let next = idx
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length
        else if (e.key === 'Home') next = 0
        else next = tabs.length - 1
        tabs[next].focus()
        const v = tabs[next].dataset.value
        if (v) setValue(v)
      }}
      {...props}
    />
  )
}

function TabsTrigger({ value, className, ...props }: React.ComponentProps<'button'> & { value: string }) {
  const ctx = useTabs()
  const selected = ctx.value === value
  return (
    <button
      type="button"
      role="tab"
      id={`${ctx.baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      data-value={value}
      onClick={() => ctx.setValue(value)}
      className={cn(
        '-mb-px border-b-2 px-3 py-2 font-mono text-xs transition-colors duration-150 ease-[ease] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle',
        selected ? 'border-candle text-bone' : 'border-transparent text-ash hover:text-bone',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ value, className, ...props }: React.ComponentProps<'div'> & { value: string }) {
  const ctx = useTabs()
  if (ctx.value !== value) return null
  return (
    <div
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      tabIndex={0}
      className={className}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
