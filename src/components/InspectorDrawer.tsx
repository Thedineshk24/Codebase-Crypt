'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Skull } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArtifactClose } from '@/components/ui/artifact'
import { ExorciseModal } from '@/components/ExorciseModal'
import { rescoreWithTodos } from '@/lib/scoring'
import { cn } from '@/lib/utils'
import type { CryptNode, HauntingType } from '@/types'

interface FileInfo {
  loc: number
  todoCount: number
  todoLines: { line: number; text: string }[]
  imports: string[]
}

const TYPE_LABEL: Record<HauntingType, string> = {
  ghost: 'Ghost',
  'cursed-relic': 'Cursed Relic',
  tombstone: 'Tombstone',
  healthy: 'Healthy',
}
const TYPE_BADGE: Record<HauntingType, string> = {
  ghost: 'text-spectral',
  'cursed-relic': 'text-ember',
  tombstone: 'text-moss',
  healthy: 'text-ash',
}
const MAX_TODOS = 10

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-bone/10 py-2 text-sm">
      <dt className="text-ash">{label}</dt>
      <dd className="font-mono text-bone">{children}</dd>
    </div>
  )
}

function Skeleton() {
  return <span aria-hidden className="skeleton inline-block h-4 w-12 rounded bg-bone/15" />
}

function Body({ owner, repo, node, onClose }: { owner: string; repo: string; node: CryptNode; onClose: () => void }) {
  const [info, setInfo] = useState<FileInfo | null>(null)
  const [failed, setFailed] = useState(false)
  const [exorcising, setExorcising] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const qs = new URLSearchParams({ owner, repo, path: node.path })
    fetch(`/api/file?${qs}`, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`status ${res.status}`)
        return res.json() as Promise<FileInfo>
      })
      .then(setInfo)
      .catch(err => {
        if (err?.name !== 'AbortError') setFailed(true)
      })
    return () => controller.abort()
  }, [owner, repo, node.path])

  const basename = node.path.split('/').pop() ?? node.path
  const loading = info === null && !failed
  const baseTodos = node.metrics.todoCount ?? 0
  const score = info ? rescoreWithTodos(node.score, baseTodos, info.todoCount) : node.score
  const delta = score - node.score
  const color = TYPE_BADGE[node.type]
  const visibleTodos = info?.todoLines.slice(0, MAX_TODOS) ?? []
  const hiddenTodos = info ? info.todoLines.length - visibleTodos.length : 0

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div aria-hidden className="haunt-stripe h-1 w-full opacity-70" />
      <header className="flex items-start justify-between gap-3 border-b border-bone/10 p-4">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[10px] tracking-[0.14em] text-candle uppercase">Inspector</p>
          <h2 className="truncate font-mono text-lg font-semibold text-bone">{basename}</h2>
          <p className="break-all font-mono text-xs text-ash">{node.path}</p>
          <Badge className={cn('mt-2', color)}>{TYPE_LABEL[node.type]}</Badge>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <div className="text-right" aria-label={`Haunting score ${score} out of 100`}>
            <span className="type-display text-4xl leading-none text-candle">{score}</span>
            <span className="font-mono text-sm text-ash">/100</span>
            {delta > 0 && <p className="text-xs text-ember">+{delta} from TODOs</p>}
          </div>
          <ArtifactClose onClick={onClose} />
        </div>
      </header>

      <div className="flex-1 space-y-6 p-4">
        {node.reasons.length > 0 && (
          <section aria-labelledby="reasons-h">
            <h3 id="reasons-h" className="mb-2 font-mono text-xs tracking-[0.12em] text-ash uppercase">Why it haunts</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-bone marker:text-ash">
              {node.reasons.map(r => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="metrics-h">
          <h3 id="metrics-h" className="sr-only">Metrics</h3>
          <dl>
            <Row label="Size">{formatBytes(node.metrics.sizeBytes)}</Row>
            <Row label="Commits (90d)">{node.metrics.commits90d}</Row>
            <Row label="Days since last edit">{node.metrics.daysSinceLastEdit}</Row>
            <Row label="LOC">{loading ? <Skeleton /> : info ? info.loc : '—'}</Row>
            <Row label="TODOs">{loading ? <Skeleton /> : info ? info.todoCount : '—'}</Row>
            <Row label="Imported by">
              {node.metrics.inboundRefs === undefined
                ? '—'
                : `${node.metrics.inboundRefs} ${node.metrics.inboundRefs === 1 ? 'file' : 'files'}`}
            </Row>
            <Row label="Imports">{loading ? <Skeleton /> : info ? info.imports.length : '—'}</Row>
          </dl>
          {failed && <p className="mt-2 text-xs text-ash">Couldn’t load file details.</p>}
        </section>

        {info && info.todoLines.length > 0 && (
          <section aria-labelledby="todos-h">
            <h3 id="todos-h" className="mb-2 font-mono text-xs tracking-[0.12em] text-ash uppercase">TODO / FIXME</h3>
            <ul className="space-y-1 font-mono text-xs">
              {visibleTodos.map(t => (
                <li key={t.line} className="flex gap-2">
                  <span className="shrink-0 text-ash">L{t.line}</span>
                  <span className="break-all text-bone">{t.text.trim()}</span>
                </li>
              ))}
            </ul>
            {hiddenTodos > 0 && <p className="mt-1 text-xs text-ash">+{hiddenTodos} more</p>}
          </section>
        )}
      </div>

      <footer className="flex flex-col gap-2 border-t border-bone/10 p-4">
        <Button onClick={() => setExorcising(true)}>
          <Skull className="size-4" />
          {node.type === 'healthy' ? 'Generate Kiro Spec' : 'Exorcise with Kiro Spec'}
        </Button>
        <a
          href={`https://github.com/${owner}/${repo}/blob/HEAD/${node.path}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-bone/20 text-sm font-medium text-bone transition-transform duration-150 ease-out active:scale-[0.97] hover:border-bone/35 hover:bg-bone/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
        >
          <ExternalLink className="size-4" />
          View on GitHub
        </a>
      </footer>

      <ExorciseModal
        open={exorcising}
        owner={owner}
        repo={repo}
        path={node.path}
        metrics={{
          score,
          type: node.type,
          commits90d: node.metrics.commits90d,
          loc: info?.loc ?? node.metrics.loc,
          todoCount: info?.todoCount ?? node.metrics.todoCount,
        }}
        onClose={() => setExorcising(false)}
      />
    </div>
  )
}

/**
 * Floating non-modal inspector. Map stays interactive; Escape closes.
 * Scrim is reserved for ExorciseModal only (design-system.md).
 */
export function InspectorDrawer({
  owner,
  repo,
  node,
  onClose,
}: {
  owner: string
  repo: string
  node: CryptNode | null
  onClose: () => void
}) {
  const open = node !== null

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Native <dialog> owns Escape while the Exorcise ritual is open.
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <aside
      aria-label={node ? `Inspector: ${node.path}` : 'Inspector'}
      aria-hidden={!open}
      className={cn(
        'pumpkin-glow-lg fixed inset-y-3 right-3 z-20 flex w-[min(100%-1.5rem,26rem)] flex-col overflow-hidden rounded-2xl border border-candle/25 bg-raised text-bone surface-highlight transition-[transform,opacity] duration-[240ms] ease-[var(--ease-drawer)]',
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-4 opacity-0',
      )}
    >
      {/* key resets fetch state and aborts stale requests when another node is picked */}
      {node && <Body key={node.id} owner={owner} repo={repo} node={node} onClose={onClose} />}
    </aside>
  )
}
