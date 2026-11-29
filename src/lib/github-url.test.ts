import { describe, it, expect } from 'vitest'
import { parseGitHubUrl } from './github-url'

const ok = { owner: 'facebook', repo: 'react' }

describe('parseGitHubUrl', () => {
  it.each([
    'https://github.com/facebook/react',
    'https://github.com/facebook/react/',
    'https://github.com/facebook/react.git',
    'https://github.com/facebook/react/tree/main/packages',
    'http://www.github.com/facebook/react',
    'github.com/facebook/react',
    'facebook/react',
    '  facebook/react  ',
  ])('parses %s', (input) => {
    expect(parseGitHubUrl(input)).toEqual(ok)
  })

  it('keeps dots in repo names', () => {
    expect(parseGitHubUrl('vercel/next.js')).toEqual({ owner: 'vercel', repo: 'next.js' })
  })

  it.each([
    '',
    '   ',
    'github.com/owner',
    'https://github.com/owner',
    'https://github.com/',
    'https://gitlab.com/owner/repo',
    'https://example.com/owner/repo',
    'owner',
    'owner/re po',
  ])('rejects %j', (input) => {
    expect(parseGitHubUrl(input)).toBeNull()
  })
})
