import { getCache } from '@vercel/functions'
import type { GuardStore } from './exorcise-guard'

/**
 * `GuardStore` backed by Vercel Runtime Cache. On Vercel it is shared by all
 * function instances in the region; elsewhere `getCache` uses process memory.
 * See the store-choice note in `exorcise-guard.ts`.
 */
export function createRuntimeCacheStore(): GuardStore {
  const cache = getCache({ namespace: 'exorcise' })
  return {
    get: key => cache.get(key),
    // name: '' keeps keys out of Vercel's cache observability labels.
    set: (key, value, ttlSeconds) => cache.set(key, value, { ttl: ttlSeconds, name: '' }),
  }
}
