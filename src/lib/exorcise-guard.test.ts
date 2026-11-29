import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  cacheSpec,
  consumeExorcise,
  createMemoryStore,
  EXORCISE_LIMIT,
  EXORCISE_WINDOW_MS,
  getCachedSpec,
  specCacheKey,
  visitorId,
  type GuardStore,
} from './exorcise-guard'

const HOUR = EXORCISE_WINDOW_MS

function clockStore(start = 1_700_000_000_000) {
  let t = start
  const store = createMemoryStore(() => t)
  return { store, now: () => t, advance: (ms: number) => (t += ms) }
}

describe('consumeExorcise', () => {
  it('allows 10 Exorcises per visitor per hour and denies the 11th', async () => {
    const { store, now, advance } = clockStore()
    for (let i = 0; i < EXORCISE_LIMIT; i++) {
      const r = await consumeExorcise(store, 'v1', now())
      expect(r.allowed).toBe(true)
      expect(r.remaining).toBe(EXORCISE_LIMIT - 1 - i)
      advance(1000)
    }
    const denied = await consumeExorcise(store, 'v1', now())
    expect(denied.allowed).toBe(false)
    expect(denied.remaining).toBe(0)
  })

  it('keeps visitors independent', async () => {
    const { store, now } = clockStore()
    for (let i = 0; i < EXORCISE_LIMIT; i++) await consumeExorcise(store, 'a', now())
    expect((await consumeExorcise(store, 'a', now())).allowed).toBe(false)
    expect((await consumeExorcise(store, 'b', now())).allowed).toBe(true)
  })

  it('frees a slot once the oldest Exorcise is an hour old (sliding window)', async () => {
    const { store, now, advance } = clockStore()
    const first = now()
    for (let i = 0; i < EXORCISE_LIMIT; i++) {
      await consumeExorcise(store, 'v', now())
      advance(60_000)
    }
    const denied = await consumeExorcise(store, 'v', now())
    expect(denied.allowed).toBe(false)
    expect(denied.resetAt).toBe(first + HOUR)
    advance(first + HOUR - now() - 1)
    expect((await consumeExorcise(store, 'v', now())).allowed).toBe(false)
    advance(1)
    expect((await consumeExorcise(store, 'v', now())).allowed).toBe(true)
    // only one slot freed
    expect((await consumeExorcise(store, 'v', now())).allowed).toBe(false)
  })

  it('denied calls do not extend the lockout', async () => {
    const { store, now, advance } = clockStore()
    for (let i = 0; i < EXORCISE_LIMIT; i++) await consumeExorcise(store, 'v', now())
    for (let i = 0; i < 50; i++) {
      advance(60_000)
      await consumeExorcise(store, 'v', now())
    }
    advance(HOUR - 50 * 60_000)
    expect((await consumeExorcise(store, 'v', now())).allowed).toBe(true)
  })

  it('shares the count across instances that share a store', async () => {
    const { store, now } = clockStore()
    // two "instances" holding separate references to one shared backend
    const instanceA: GuardStore = { get: k => store.get(k), set: (k, v, t) => store.set(k, v, t) }
    const instanceB: GuardStore = { get: k => store.get(k), set: (k, v, t) => store.set(k, v, t) }
    for (let i = 0; i < EXORCISE_LIMIT; i++) await consumeExorcise(i % 2 ? instanceA : instanceB, 'v', now())
    expect((await consumeExorcise(instanceA, 'v', now())).allowed).toBe(false)
    expect((await consumeExorcise(instanceB, 'v', now())).allowed).toBe(false)
  })

  it('fails open when the store errors', async () => {
    const broken: GuardStore = {
      get: async () => {
        throw new Error('down')
      },
      set: async () => {
        throw new Error('down')
      },
    }
    expect((await consumeExorcise(broken, 'v', Date.now())).allowed).toBe(true)
  })

  it('property: within one window, exactly min(n, limit) sequential calls are allowed', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 30 }),
        fc.array(fc.integer({ min: 0, max: Math.floor(HOUR / 31) }), { minLength: 30, maxLength: 30 }),
        async (n, gaps) => {
          const { store, now, advance } = clockStore()
          let allowed = 0
          for (let i = 0; i < n; i++) {
            if ((await consumeExorcise(store, 'v', now())).allowed) allowed++
            advance(gaps[i])
          }
          expect(allowed).toBe(Math.min(n, EXORCISE_LIMIT))
        },
      ),
    )
  })
})

describe('visitorId', () => {
  it('hashes the first x-forwarded-for address and never exposes the raw IP', () => {
    const id = visitorId(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))
    expect(id).toMatch(/^[0-9a-f]{64}$/)
    expect(id).not.toContain('203.0.113.7')
    expect(id).toBe(visitorId(new Headers({ 'x-real-ip': '203.0.113.7' })))
    expect(id).not.toBe(visitorId(new Headers({ 'x-forwarded-for': '203.0.113.8' })))
  })
})

describe('spec cache', () => {
  const spec = { requirements: 'r', design: 'd', tasks: 't' }

  it('returns a stored bundle for the same owner, repo, path, and content', async () => {
    const { store } = clockStore()
    const key = specCacheKey('expressjs', 'express', 'lib/router.js', 'code')
    expect(await getCachedSpec(store, key)).toBeNull()
    await cacheSpec(store, key, spec)
    expect(await getCachedSpec(store, specCacheKey('expressjs', 'express', 'lib/router.js', 'code'))).toEqual(spec)
  })

  it('misses when any of owner, repo, path, or content changes', async () => {
    const { store } = clockStore()
    await cacheSpec(store, specCacheKey('o', 'r', 'p', 'c'), spec)
    for (const key of [
      specCacheKey('o2', 'r', 'p', 'c'),
      specCacheKey('o', 'r2', 'p', 'c'),
      specCacheKey('o', 'r', 'p2', 'c'),
      specCacheKey('o', 'r', 'p', 'c2'),
    ]) {
      expect(await getCachedSpec(store, key)).toBeNull()
    }
  })

  it('property: distinct (owner, repo, path, content) tuples get distinct keys', () => {
    const part = fc.string({ maxLength: 12 })
    fc.assert(
      fc.property(fc.tuple(part, part, part, part), fc.tuple(part, part, part, part), (a, b) => {
        const norm = (t: string[]) => [t[0].toLowerCase(), t[1].toLowerCase(), t[2], t[3]].join('\u0000')
        fc.pre(norm(a) !== norm(b))
        expect(specCacheKey(...a)).not.toBe(specCacheKey(...b))
      }),
    )
  })

  it('ignores malformed cache entries', async () => {
    const { store } = clockStore()
    await store.set('k', { requirements: 'r' }, 60)
    expect(await getCachedSpec(store, 'k')).toBeNull()
  })

  it('expires entries after the TTL', async () => {
    const { store, advance } = clockStore()
    await cacheSpec(store, 'k', spec)
    advance(8 * 24 * HOUR)
    expect(await getCachedSpec(store, 'k')).toBeNull()
  })
})
