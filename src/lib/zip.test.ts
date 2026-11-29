import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import JSZip from 'jszip'
import { slugify, buildSpecZip } from './zip'

describe('slugify', () => {
  it('converts a path', () => {
    expect(slugify('src/lib/Foo.ts')).toBe('src-lib-foo-ts')
  })
  it('produces a clean slug for any input with an alphanumeric', () => {
    fc.assert(
      fc.property(
        fc.string().filter(s => /[a-zA-Z0-9]/.test(s)),
        s => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slugify(s)),
      ),
    )
  })
})

describe('buildSpecZip', () => {
  it('contains the three spec files under .kiro/specs', async () => {
    const blob = await buildSpecZip('a-ts', { requirements: 'R', design: 'D', tasks: 'T' })
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    const base = '.kiro/specs/exorcise-a-ts/'
    expect(await zip.file(base + 'requirements.md')!.async('string')).toBe('R')
    expect(await zip.file(base + 'design.md')!.async('string')).toBe('D')
    expect(await zip.file(base + 'tasks.md')!.async('string')).toBe('T')
  })
})
