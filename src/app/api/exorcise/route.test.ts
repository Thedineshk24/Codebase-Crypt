import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'

const generateObject = vi.fn()
vi.mock('ai', () => ({ generateObject: (...args: unknown[]) => generateObject(...args) }))
vi.mock('@ai-sdk/google', () => ({ createGoogleGenerativeAI: () => () => 'model' }))
vi.mock('@/lib/raw-file', () => ({ fetchRawFile: async () => 'const x = 1\n' }))

// Each test gets a fresh store so counts and cache entries don't leak between tests.
vi.mock('@/lib/runtime-cache-store', async () => {
  const { createMemoryStore } = await import('@/lib/exorcise-guard')
  let store = createMemoryStore()
  return { createRuntimeCacheStore: () => store, __reset: () => (store = createMemoryStore()) }
})

const { POST } = await import('./route')
const storeModule = (await import('@/lib/runtime-cache-store')) as unknown as { __reset: () => void }

const metrics = { score: 80, type: 'cursed', commits90d: 12, loc: 300, todoCount: 2 }
const call = (path: string, ip = '198.51.100.1') =>
  POST(
    new Request('http://localhost/api/exorcise', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify({ owner: 'o', repo: 'r', path, metrics }),
    }),
  )

const prevKey = process.env.GEMINI_API_KEY
beforeEach(() => {
  process.env.GEMINI_API_KEY = 'test-key'
  storeModule.__reset()
  generateObject.mockReset()
  generateObject.mockResolvedValue({ object: { requirements: 'R', design: 'D', tasks: 'T' } })
})
afterAll(() => {
  process.env.GEMINI_API_KEY = prevKey
})

describe('POST /api/exorcise', () => {
  it('serves a repeat Exorcise of the same file from cache without an LLM call', async () => {
    const first = await (await call('a.ts')).json()
    expect(first).toMatchObject({ requirements: 'R', source: 'gemini' })
    const second = await (await call('a.ts')).json()
    expect(second).toMatchObject({ requirements: 'R', source: 'gemini', cached: true })
    expect(generateObject).toHaveBeenCalledTimes(1)
  })

  it('returns the template with a note, HTTP 200, on the 11th Exorcise in an hour', async () => {
    for (let i = 0; i < 10; i++) expect((await (await call(`f${i}.ts`)).json()).source).toBe('gemini')
    const res = await call('f10.ts')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.source).toBe('fallback')
    expect(body.note).toMatch(/10 AI Exorcises/)
    expect(body.requirements).toContain('f10.ts')
    expect(generateObject).toHaveBeenCalledTimes(10)
    // another visitor is unaffected
    expect((await (await call('f10.ts', '198.51.100.2')).json()).source).toBe('gemini')
  })

  it('still serves cached bundles to a visitor over the limit', async () => {
    for (let i = 0; i < 10; i++) await call(`f${i}.ts`)
    const body = await (await call('f0.ts')).json()
    expect(body).toMatchObject({ source: 'gemini', cached: true })
  })

  it('returns the template with a note when the LLM fails, and does not cache it', async () => {
    generateObject.mockRejectedValueOnce(new Error('429'))
    const failed = await (await call('b.ts')).json()
    expect(failed.source).toBe('fallback')
    expect(failed.note).toMatch(/template/)
    const retry = await (await call('b.ts')).json()
    expect(retry.source).toBe('gemini')
    expect(retry.cached).toBeUndefined()
  })

  it('returns the template with a note when no API key is configured', async () => {
    delete process.env.GEMINI_API_KEY
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY
    const body = await (await call('c.ts')).json()
    expect(body.source).toBe('fallback')
    expect(body.note).toMatch(/not configured/)
    expect(generateObject).not.toHaveBeenCalled()
  })
})
