import { describe, expect, it } from 'vitest'
import { encodeGitHubPath, githubFileUrl, isSyntheticDemo } from './github-file-url'

describe('isSyntheticDemo', () => {
  it('flags haunted-checkout story fixture', () => {
    expect(isSyntheticDemo('codebase-crypt', 'haunted-checkout')).toBe(true)
    expect(isSyntheticDemo('expressjs', 'express')).toBe(false)
  })
})

describe('encodeGitHubPath', () => {
  it('encodes each segment', () => {
    expect(encodeGitHubPath('src/foo bar.ts')).toBe('src/foo%20bar.ts')
    expect(encodeGitHubPath('/a/b/c')).toBe('a/b/c')
  })
})

describe('githubFileUrl', () => {
  it('returns null for synthetic demos', () => {
    expect(githubFileUrl('codebase-crypt', 'haunted-checkout', 'src/checkout.ts')).toBeNull()
  })

  it('builds a main-branch blob URL with encoded path', () => {
    expect(githubFileUrl('expressjs', 'express', 'lib/application.js')).toBe(
      'https://github.com/expressjs/express/blob/main/lib/application.js',
    )
    expect(githubFileUrl('o', 'r', 'docs/a b.md')).toBe(
      'https://github.com/o/r/blob/main/docs/a%20b.md',
    )
  })

  it('never uses HEAD (github.com 404s)', () => {
    const url = githubFileUrl('expressjs', 'express', 'Readme.md')
    expect(url).not.toMatch(/\/blob\/HEAD\//)
  })
})
