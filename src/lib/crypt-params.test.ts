import { describe, it, expect } from 'vitest'
import { errorKindForStatus, isValidRepoRef } from './crypt-params'

describe('isValidRepoRef', () => {
  it.each([
    ['expressjs', 'express'],
    ['a-b', 'next.js'],
    ['x', '_underscore-and.dots'],
  ])('accepts %s/%s', (o, r) => expect(isValidRepoRef(o, r)).toBe(true))

  it.each([
    ['bad..owner', 'x'],
    ['under_score', 'x'],
    ['owner', 'bad repo'],
    ['owner', '..'],
    ['owner', '.'],
    ['', 'x'],
    ['owner', ''],
    ['own%er', 'x'],
  ])('rejects %s/%s', (o, r) => expect(isValidRepoRef(o, r)).toBe(false))
})

describe('errorKindForStatus', () => {
  it('maps statuses', () => {
    expect(errorKindForStatus(404)).toBe('not_found')
    expect(errorKindForStatus(403)).toBe('rate_limited')
    expect(errorKindForStatus(400)).toBe('error')
    expect(errorKindForStatus(500)).toBe('error')
  })
})
