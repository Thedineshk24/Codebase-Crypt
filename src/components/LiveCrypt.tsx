'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { CryptExplorer } from '@/components/CryptExplorer'
import { ErrorCard, type ErrorKind } from '@/components/ErrorCard'
import { SummonLoader } from '@/components/SummonLoader'
import { errorKindForStatus } from '@/lib/crypt-params'
import type { EntityFilter } from '@/lib/filter'
import type { CryptData } from '@/types'

export const LIVE_TIMEOUT_MS = 20_000

type State =
  | { status: 'loading' }
  | { status: 'ready'; data: CryptData }
  | { status: 'error'; kind: ErrorKind; message?: string }

export function LiveCrypt({
  owner,
  repo,
  demos,
  initialFile = null,
  initialFilter = 'all',
}: {
  owner: string
  repo: string
  demos: ReactNode
  initialFile?: string | null
  initialFilter?: EntityFilter
}) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, LIVE_TIMEOUT_MS)

    async function run() {
      try {
        const qs = new URLSearchParams({ owner, repo })
        const res = await fetch(`/api/analyze?${qs}`, { signal: controller.signal })
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null
          setState({
            status: 'error',
            kind: errorKindForStatus(res.status),
            message: body?.message,
          })
          return
        }
        const data = (await res.json()) as CryptData
        setState({ status: 'ready', data })
      } catch (e) {
        if (controller.signal.aborted && !timedOut) return
        setState({
          status: 'error',
          kind: 'error',
          message: timedOut
            ? 'The request timed out after 20 seconds. Please try again.'
            : e instanceof Error
              ? e.message
              : 'Network error',
        })
      } finally {
        clearTimeout(timer)
      }
    }
    void run()

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [owner, repo, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  if (state.status === 'loading') return <SummonLoader owner={owner} repo={repo} />
  if (state.status === 'error') {
    return (
      <ErrorCard
        kind={state.kind}
        owner={owner}
        repo={repo}
        message={state.message}
        demos={demos}
        onRetry={state.kind === 'not_found' ? undefined : retry}
      />
    )
  }
  return (
    <CryptExplorer
      key={`${owner}/${repo}`}
      data={state.data}
      initialFile={initialFile}
      initialFilter={initialFilter}
    />
  )
}
