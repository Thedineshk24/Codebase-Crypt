import { describe, expect, it } from 'vitest'
import { cryptDeepLink, parseEntityFilter } from './crypt-url'

describe('parseEntityFilter', () => {
  it('accepts known filters and falls back to all', () => {
    expect(parseEntityFilter('ghost')).toBe('ghost')
    expect(parseEntityFilter('cursed-relic')).toBe('cursed-relic')
    expect(parseEntityFilter('nope')).toBe('all')
    expect(parseEntityFilter(null)).toBe('all')
  })
})

describe('cryptDeepLink', () => {
  it('omits default query params', () => {
    expect(cryptDeepLink('a', 'b')).toBe('/crypt/a/b')
  })

  it('encodes file and filter', () => {
    expect(cryptDeepLink('a', 'b', { file: 'src/x.ts', filter: 'ghost' })).toBe(
      '/crypt/a/b?filter=ghost&file=src%2Fx.ts',
    )
  })
})
