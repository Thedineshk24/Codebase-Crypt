/**
 * Exorcise protection: a per-visitor rate limit and a spec bundle cache.
 *
 * All logic runs against the small `GuardStore` interface with an injected
 * clock, so tests drive it with `createMemoryStore`. The route wires in
 * `createRuntimeCacheStore` (Vercel Runtime Cache).
 *
 * Store choice: Vercel Runtime Cache (`getCache` from `@vercel/functions`)
 * needs no provisioning and is shared by every function instance of a
 * deployment environment in one Vercel region. Outside Vercel, `getCache`
 * itself falls back to per-process memory, which is right for local dev.
 * Limits of this choice:
 *   - get/set only, no atomic increment. Concurrent requests from one visitor
 *     can read the same count, so a parallel burst can slip a few requests
 *     past the limit. Sequential use is counted exactly.
 *   - Entries are regional. A visitor routed to two regions gets two budgets.
 *     This project runs functions in one region, so in practice it is one.
 *   - It is a cache: entries can be evicted early, which only ever resets a
 *     visitor's count to zero (fails open, never blocks a legitimate visitor).
 * A strictly atomic, global counter needs a provisioned store (Upstash Redis
 * via the Vercel Marketplace) or a Vercel WAF rate-limit rule checked with
 * `@vercel/firewall`. Either can implement `GuardStore` or replace
 * `consumeExorcise` without touching the route.
 */
import { createHash } from 'node:crypto'
import type { ExorciseSpec } from './exorcise-fallback'

export const EXORCISE_LIMIT = 10
export const EXORCISE_WINDOW_MS = 60 * 60 * 1000
export const SPEC_CACHE_TTL_S = 7 * 24 * 60 * 60

export interface GuardStore {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/**
 * Hashed visitor id from the client IP. The raw IP is never returned, stored,
 * or logged. Requests with no IP header share one bucket.
 */
export function visitorId(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = forwarded || headers.get('x-real-ip')?.trim() || 'unknown'
  return sha256(`exorcise-visitor:${ip}`)
}

export interface LimitResult {
  allowed: boolean
  remaining: number
  /** Epoch ms when the oldest counted Exorcise leaves the window. */
  resetAt: number
}

/**
 * Sliding-window limiter: the store keeps the timestamps of the visitor's
 * Exorcises in the last hour. An allowed call records itself; a denied call
 * records nothing. A store error fails open so the demo keeps working.
 */
export async function consumeExorcise(
  store: GuardStore,
  visitor: string,
  now: number,
  limit = EXORCISE_LIMIT,
  windowMs = EXORCISE_WINDOW_MS,
): Promise<LimitResult> {
  const key = `rl:${visitor}`
  let stamps: number[] = []
  try {
    const raw = await store.get(key)
    if (Array.isArray(raw)) stamps = raw.filter((t): t is number => typeof t === 'number' && t > now - windowMs && t <= now)
  } catch {
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs }
  }
  stamps.sort((a, b) => a - b)
  if (stamps.length >= limit) {
    return { allowed: false, remaining: 0, resetAt: stamps[stamps.length - limit] + windowMs }
  }
  const next = [...stamps, now]
  try {
    await store.set(key, next, Math.ceil(windowMs / 1000))
  } catch {
    // fail open
  }
  return { allowed: true, remaining: limit - next.length, resetAt: next[0] + windowMs }
}

/** Cache key from owner, repo, path, and the SHA-256 of the file content. */
export function specCacheKey(owner: string, repo: string, path: string, content: string): string {
  const id = sha256(JSON.stringify([owner.toLowerCase(), repo.toLowerCase(), path]))
  return `spec:${id}:${sha256(content)}`
}

const isSpec = (v: unknown): v is ExorciseSpec => {
  if (typeof v !== 'object' || v === null) return false
  const o = v as Record<string, unknown>
  return typeof o.requirements === 'string' && typeof o.design === 'string' && typeof o.tasks === 'string'
}

export async function getCachedSpec(store: GuardStore, key: string): Promise<ExorciseSpec | null> {
  try {
    const v = await store.get(key)
    return isSpec(v) ? { requirements: v.requirements, design: v.design, tasks: v.tasks } : null
  } catch {
    return null
  }
}

/** Stores an LLM-generated spec bundle. Never call this with a fallback bundle. */
export async function cacheSpec(store: GuardStore, key: string, spec: ExorciseSpec): Promise<void> {
  try {
    await store.set(key, { requirements: spec.requirements, design: spec.design, tasks: spec.tasks }, SPEC_CACHE_TTL_S)
  } catch {
    // a cache write failure only costs a future LLM call
  }
}

/** In-memory store with TTL. Used by tests; `now` is injectable. */
export function createMemoryStore(now: () => number = Date.now): GuardStore {
  const map = new Map<string, { value: unknown; expiresAt: number }>()
  return {
    async get(key) {
      const e = map.get(key)
      if (!e) return null
      if (e.expiresAt <= now()) {
        map.delete(key)
        return null
      }
      return structuredClone(e.value)
    },
    async set(key, value, ttlSeconds) {
      map.set(key, { value: structuredClone(value), expiresAt: now() + ttlSeconds * 1000 })
    },
  }
}

export function minutesUntil(resetAt: number, now: number): number {
  return Math.max(1, Math.ceil((resetAt - now) / 60000))
}
