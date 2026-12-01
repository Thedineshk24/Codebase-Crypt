'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, Skull } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArtifactClose } from '@/components/ui/artifact'
import { ExorciseModal } from '@/components/ExorciseModal'
import { absoluteCryptDeepLink } from '@/lib/crypt-url'
import { githubFileUrl, isSyntheticDemo } from '@/lib/github-file-url'
import type { SeanceInsight } from '@/lib/seance'
import type { EntityFilter } from '@/lib/filter'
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

function Body({
  owner,
  repo,
  node,
  present,
  seanceInsight,
  filter,
  exorcised,
  onClose,
  onExorcised,
}: {
  owner: string
  repo: string
  node: CryptNode
  /** Today’s node — Exorcise always targets the live file, not a past frame. */
  present: CryptNode | null
  seanceInsight: SeanceInsight | null
  filter: EntityFilter
  exorcised: boolean
  onClose: () => void
  onExorcised: (nodeId: string) => void
}) {
  const synthetic = isSyntheticDemo(owner, repo)
  const githubHref = githubFileUrl(owner, repo, node.path)
  const [info, setInfo] = useState<FileInfo | null>(() =>
    synthetic
      ? {
          loc: node.metrics.loc ?? 0,
          todoCount: node.metrics.todoCount ?? 0,
          todoLines: [],
          imports: [],
        }
      : null,
  )
  const [failed, setFailed] = useState(false)
  const [exorcising, setExorcising] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    // Story fixtures have no real GitHub source — metrics are embedded on the node.
    if (synthetic) return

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
  }, [owner, repo, node.path, node.metrics.loc, node.metrics.todoCount, synthetic])

  const markDone = useCallback(() => onExorcised(node.id), [node.id, onExorcised])

  const basename = node.path.split('/').pop() ?? node.path
  const loading = !synthetic && info === null && !failed
  const baseTodos = node.metrics.todoCount ?? 0
  // Only rescore when we actually fetched live TODO lines — never when the
  // file API 404'd (zeros) or for synthetic fixtures that already baked TODOs in.
  const score =
    info && !failed && !synthetic
      ? rescoreWithTodos(node.score, baseTodos, info.todoCount)
      : node.score
  const delta = score - node.score
  const color = TYPE_BADGE[node.type]
  const displayLoc = info?.loc ?? node.metrics.loc
  const displayTodos = info?.todoCount ?? node.metrics.todoCount
  const visibleTodos = info?.todoLines.slice(0, MAX_TODOS) ?? []
  const hiddenTodos = info ? info.todoLines.length - visibleTodos.length : 0

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div aria-hidden className="haunt-stripe h-1 w-full shrink-0 opacity-70" />
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-bone/10 p-4">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[10px] tracking-[0.14em] text-candle uppercase">Inspector</p>
          <h2 className="truncate font-mono text-lg font-semibold text-bone">{basename}</h2>
          <p className="break-all font-mono text-xs text-ash">{node.path}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge className={color}>{TYPE_LABEL[node.type]}</Badge>
            {exorcised && <Badge className="text-candle">Exorcised</Badge>}
          </div>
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

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4">
        {seanceInsight && (
          <section aria-labelledby="seance-h">
            <h3 id="seance-h" className="mb-2 font-mono text-xs tracking-[0.12em] text-ash uppercase">
              Séance
            </h3>
            <dl>
              <Row label="First haunted">{seanceInsight.firstHaunted}</Row>
              <Row label="Peak score">
                {seanceInsight.peakScore}
                <span className="ml-2 text-ash">{seanceInsight.peakLabel}</span>
              </Row>
              <Row label="Since first sample">
                {seanceInsight.delta > 0 ? `+${seanceInsight.delta}` : seanceInsight.delta}
              </Row>
            </dl>
            {!seanceInsight.onToday && (
              <p className="mt-2 text-xs text-ash">
                Showing {seanceInsight.frameLabel}. Exorcise uses today’s file.
              </p>
            )}
          </section>
        )}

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
            <Row label="LOC">
              {loading ? <Skeleton /> : displayLoc !== undefined ? displayLoc : '—'}
            </Row>
            <Row label="TODOs">
              {loading ? <Skeleton /> : displayTodos !== undefined ? displayTodos : '—'}
            </Row>
            <Row label="Imported by">
              {node.metrics.inboundRefs === undefined
                ? '—'
                : `${node.metrics.inboundRefs} ${node.metrics.inboundRefs === 1 ? 'file' : 'files'}`}
            </Row>
            <Row label="Imports">
              {loading ? <Skeleton /> : info ? info.imports.length : '—'}
            </Row>
          </dl>
          {failed && (
            <p className="mt-2 text-xs text-ash">
              Couldn’t load live file details — showing map metrics.
            </p>
          )}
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

      <footer className="flex shrink-0 flex-col gap-2 border-t border-bone/10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button onClick={() => setExorcising(true)} disabled={exorcised}>
          <Skull className="size-4" />
          {exorcised
            ? 'Already Exorcised'
            : node.type === 'healthy'
              ? 'Generate Kiro Spec'
              : 'Exorcise with Kiro Spec'}
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            const url = absoluteCryptDeepLink(owner, repo, { file: node.path, filter })
            try {
              await navigator.clipboard.writeText(url)
              setCopiedLink(true)
              window.setTimeout(() => setCopiedLink(false), 2000)
            } catch {
              // clipboard unavailable
            }
          }}
        >
          {copiedLink ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copiedLink ? 'Link copied' : 'Copy deep link'}
        </Button>
        {githubHref ? (
          <a
            href={githubHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-bone/20 text-sm font-medium text-bone transition-transform duration-150 ease-out active:scale-[0.97] hover:border-bone/35 hover:bg-bone/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
          >
            <ExternalLink className="size-4" />
            View on GitHub
          </a>
        ) : (
          <p className="rounded-md border border-bone/10 px-3 py-2 text-center text-xs text-ash">
            Story fixture — not a live GitHub repo
          </p>
        )}
      </footer>

      <ExorciseModal
        open={exorcising}
        owner={owner}
        repo={repo}
        path={node.path}
        metrics={{
          score: present?.score ?? score,
          type: present?.type ?? node.type,
          commits90d: present?.metrics.commits90d ?? node.metrics.commits90d,
          loc: present?.metrics.loc ?? displayLoc,
          todoCount: present?.metrics.todoCount ?? displayTodos,
        }}
        onClose={() => setExorcising(false)}
        onComplete={markDone}
      />
    </div>
  )
}

/**
 * Floating non-modal inspector. Map stays interactive; Escape closes.
 * On small screens it becomes a bottom sheet (mobile pass).
 */
export function InspectorDrawer({
  owner,
  repo,
  node,
  present = null,
  seanceInsight = null,
  filter = 'all',
  exorcised = false,
  onClose,
  onExorcised,
}: {
  owner: string
  repo: string
  node: CryptNode | null
  present?: CryptNode | null
  seanceInsight?: SeanceInsight | null
  filter?: EntityFilter
  exorcised?: boolean
  onClose: () => void
  onExorcised: (nodeId: string) => void
}) {
  const open = node !== null

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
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
        'pumpkin-glow-lg fixed z-20 flex flex-col overflow-hidden border border-candle/25 bg-raised text-bone surface-highlight transition-[transform,opacity] duration-[240ms] ease-[var(--ease-drawer)]',
        // Desktop: right rail
        'md:inset-y-3 md:right-3 md:left-auto md:w-[min(100%-1.5rem,26rem)] md:rounded-2xl',
        // Mobile: bottom sheet
        'inset-x-0 bottom-0 max-md:h-[min(72dvh,36rem)] max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:overscroll-contain',
        open
          ? 'translate-y-0 opacity-100 md:translate-x-0'
          : 'pointer-events-none translate-y-full opacity-0 md:translate-x-4 md:translate-y-0',
      )}
    >
      <div
        aria-hidden
        className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-bone/20 md:hidden"
      />
      {node && (
        <Body
          key={node.id}
          owner={owner}
          repo={repo}
          node={node}
          present={present}
          seanceInsight={seanceInsight}
          filter={filter}
          exorcised={exorcised}
          onClose={onClose}
          onExorcised={onExorcised}
        />
      )}
    </aside>
  )
}
