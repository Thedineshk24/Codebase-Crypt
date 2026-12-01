'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Artifact,
  ArtifactAction,
  ArtifactActions,
  ArtifactClose,
  ArtifactContent,
  ArtifactDescription,
  ArtifactHeader,
  ArtifactTitle,
} from '@/components/ui/artifact'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { buildFallbackSpec, type ExorciseMetrics, type ExorciseSpec } from '@/lib/exorcise-fallback'
import {
  canPickDirectory,
  detectKiroDesktop,
  joinAbsolute,
  kiroOpenFileUrl,
  kiroRootPlaceholder,
  loadKiroRoot,
  pickWorkspaceDirectory,
  saveKiroRoot,
  specFolder,
  writeSpecBundle,
} from '@/lib/kiro-link'
import { buildSpecZip, slugify } from '@/lib/zip'

type Source = 'gemini' | 'fallback'
type Result = { spec: ExorciseSpec; source: Source; note?: string }

const TABS = [
  { value: 'requirements', file: 'requirements.md' },
  { value: 'design', file: 'design.md' },
  { value: 'tasks', file: 'tasks.md' },
] as const
type TabKey = (typeof TABS)[number]['value']

const CLIENT_TIMEOUT_MS = 15000
/** Even a fast LLM response holds the ritual for this long (req 9). */
const MIN_RITUAL_MS = 1400
const RITUAL_LINES = [
  'Dimming the Inspector…',
  'The node light gutters out…',
  'A wisp rises from the file…',
  'Materializing the Kiro spec…',
]

function isSpec(v: unknown): v is ExorciseSpec {
  if (typeof v !== 'object' || v === null) return false
  const o = v as Record<string, unknown>
  return ['requirements', 'design', 'tasks'].every(k => typeof o[k] === 'string' && (o[k] as string).length > 0)
}

function Body({
  owner,
  repo,
  path,
  metrics,
  onClose,
  onComplete,
}: {
  owner: string
  repo: string
  path: string
  metrics: ExorciseMetrics
  onClose: () => void
  onComplete?: () => void
}) {
  const [result, setResult] = useState<Result | null>(null)
  const [tab, setTab] = useState<TabKey>('requirements')
  const [copied, setCopied] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const [kiroRoot, setKiroRoot] = useState(loadKiroRoot)
  const [kiroOs] = useState(() =>
    detectKiroDesktop(
      typeof navigator === 'undefined'
        ? undefined
        : { userAgent: navigator.userAgent, platform: navigator.platform },
    ),
  )
  const [wroteFolder, setWroteFolder] = useState<string | null>(null)
  const [kiroNote, setKiroNote] = useState<string | null>(null)
  const [kiroError, setKiroError] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)
  const [ritualLine, setRitualLine] = useState(0)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const metricsRef = useRef(metrics)
  const completed = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const startedAt = useRef(0)
  useEffect(() => {
    onCompleteRef.current = onComplete
  })

  useEffect(() => {
    const id = window.setInterval(() => {
      setRitualLine((i) => (i >= RITUAL_LINES.length - 1 ? i : i + 1))
    }, 450)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)
    startedAt.current = performance.now()

    const finish = async (r: Result) => {
      const elapsed = performance.now() - startedAt.current
      const wait = Math.max(0, MIN_RITUAL_MS - elapsed)
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
      if (cancelled) return
      setResult(r)
      if (!completed.current) {
        completed.current = true
        onCompleteRef.current?.()
      }
    }
    const fallback = () =>
      void finish({ spec: buildFallbackSpec(path, metricsRef.current), source: 'fallback' })

    fetch('/api/exorcise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner, repo, path, metrics: metricsRef.current }),
      signal: controller.signal,
    })
      .then(async res => {
        if (!res.ok) throw new Error(`status ${res.status}`)
        const data: unknown = await res.json()
        if (!isSpec(data)) throw new Error('bad payload')
        const source = (data as { source?: unknown }).source === 'gemini' ? 'gemini' : 'fallback'
        if (cancelled) return
        const note = (data as { note?: unknown }).note
        await finish({
          spec: { requirements: data.requirements, design: data.design, tasks: data.tasks },
          source,
          note: typeof note === 'string' && note ? note : undefined,
        })
      })
      .catch(() => {
        if (!cancelled) fallback()
      })
      .finally(() => clearTimeout(timer))

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [owner, repo, path])

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const slug = slugify(path)
  const title = `exorcise-${slug}`

  const copy = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.spec[tab])
      setCopied(true)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard unavailable; leave state unchanged
    }
  }

  const requirementsUrl = (() => {
    if (!wroteFolder) return null
    const full = joinAbsolute(kiroRoot, ...wroteFolder.split('/'), 'requirements.md')
    return full ? kiroOpenFileUrl(full) : null
  })()

  const writeForKiro = async () => {
    if (!result) return
    setKiroError(null)
    setKiroNote(null)
    if (!canPickDirectory()) {
      setWroteFolder(specFolder(slug))
      setKiroNote(
        'This browser can’t write into a local folder. Download the zip, unzip it at the repo root, then open the file in Kiro.',
      )
      return
    }
    try {
      setWriting(true)
      const root = await pickWorkspaceDirectory()
      const folder = await writeSpecBundle(root, slug, result.spec)
      setWroteFolder(folder)
      setKiroNote(
        'Wrote the spec bundle. If Kiro already has this folder open, it shows up under Specs. Otherwise open requirements.md below.',
      )
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setKiroError('Couldn’t write the spec into that folder.')
    } finally {
      setWriting(false)
    }
  }

  const download = async () => {
    if (!result) return
    setDownloadError(false)
    try {
      const blob = await buildSpecZip(slug, result.spec)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}.zip`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setDownloadError(true)
    }
  }

  if (!result) {
    return (
      <div
        className="exorcise-ritual flex h-56 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border border-candle/25 bg-raised pumpkin-glow-md surface-highlight"
        role="status"
      >
        <div aria-hidden className="exorcise-wisp" />
        <p className="type-display text-2xl text-candle">Ritual in progress</p>
        <p className="shimmer font-mono text-sm">{RITUAL_LINES[ritualLine]}</p>
      </div>
    )
  }

  return (
    <Artifact className="max-md:h-full max-md:max-h-none max-md:rounded-none">
      <ArtifactHeader>
        <div className="min-w-0">
          <ArtifactTitle>{title}</ArtifactTitle>
          <ArtifactDescription>
            {result.note ?? (result.source === 'fallback' ? 'Generated from template (AI unavailable)' : 'Generated by Gemini')}
          </ArtifactDescription>
        </div>
        <ArtifactActions>
          <ArtifactAction label={copied ? 'Copied' : 'Copy'} icon={copied ? Check : Copy} onClick={copy}>
            {copied ? 'Copied' : null}
          </ArtifactAction>
          <ArtifactAction label="Download .zip" icon={Download} onClick={download} />
          <ArtifactClose onClick={onClose} />
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent>
        <Tabs value={tab} onValueChange={v => setTab(v as TabKey)}>
          <TabsList>
            {TABS.map(t => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.file}
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map(t => (
            <TabsContent key={t.value} value={t.value} className="pt-3">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-bone">
                {result.spec[t.value]}
              </pre>
            </TabsContent>
          ))}
        </Tabs>
        {downloadError && <p role="alert" className="mt-3 text-xs text-ember">Could not build the zip.</p>}
        <div className="mt-4 rounded-xl border border-bone/10 p-3">
          <p className="text-sm font-medium text-bone">Open in Kiro</p>
          <p className="mt-1 text-xs leading-relaxed text-ash">
            Kiro IDE on macOS, Windows, and Linux opens a file that is already on disk (
            <span className="font-mono">kiro://file/…</span>). Pick your local clone and we write{' '}
            <span className="font-mono">{specFolder(slug)}</span>. Paste the full path the way that computer
            writes it.
          </p>
          <Button type="button" className="mt-3" onClick={writeForKiro} disabled={writing}>
            {writing ? 'Writing spec…' : 'Write spec to folder'}
          </Button>
          {wroteFolder && (
            <label className="mt-3 block text-xs text-ash">
              Full path of that folder
              <Input
                className="mt-1 h-11 font-mono text-base sm:h-9 sm:text-sm"
                value={kiroRoot}
                spellCheck={false}
                placeholder={kiroRootPlaceholder(kiroOs)}
                onChange={(e) => {
                  setKiroRoot(e.target.value)
                  saveKiroRoot(e.target.value)
                }}
              />
            </label>
          )}
          {requirementsUrl && (
            <a
              href={requirementsUrl}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-md border border-bone/20 px-4 text-sm font-medium text-bone transition-transform duration-150 ease-out active:scale-[0.97] hover:border-candle/40 hover:bg-bone/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
            >
              Open requirements.md in Kiro
            </a>
          )}
          {wroteFolder && !requirementsUrl && (
            <p className="mt-2 text-xs text-ash">Enter that folder’s full path to build the Kiro link.</p>
          )}
          {kiroNote && <p className="mt-2 text-xs text-ash">{kiroNote}</p>}
          {kiroError && (
            <p role="alert" className="mt-2 text-xs text-ember">
              {kiroError}
            </p>
          )}
        </div>
      </ArtifactContent>
    </Artifact>
  )
}

export function ExorciseModal({
  open,
  owner,
  repo,
  path,
  metrics,
  onClose,
  onComplete,
}: {
  open: boolean
  owner: string
  repo: string
  path: string
  metrics: ExorciseMetrics
  onClose: () => void
  onComplete?: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      label="Exorcise with Kiro Spec"
      className="inset-0 m-auto w-[min(48rem,calc(100vw-2rem))] max-w-none max-md:m-0 max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:w-full max-md:max-w-none max-md:rounded-none max-md:pt-[env(safe-area-inset-top)] max-md:pb-[env(safe-area-inset-bottom)]"
    >
      {/* Mounted only while open so each opening starts in the loading state. */}
      {open && (
        <Body
          owner={owner}
          repo={repo}
          path={path}
          metrics={metrics}
          onClose={onClose}
          onComplete={onComplete}
        />
      )}
    </Dialog>
  )
}
