import { describe, it, expect } from 'vitest'
import { buildFallbackSpec } from './exorcise-fallback'

describe('buildFallbackSpec', () => {
  it('embeds path and metrics in three non-empty sections', () => {
    const s = buildFallbackSpec('src/a.ts', { score: 72, type: 'ghost', commits90d: 3, loc: 120, todoCount: 2 })
    expect(s.requirements).toContain('src/a.ts')
    expect(s.requirements).toContain('72/100')
    expect(s.design).toContain('Lines of code: 120')
    expect(s.design).toContain('TODO count: 2')
    expect(s.tasks.length).toBeGreaterThan(0)
  })
  it('uses defaults for missing optional metrics', () => {
    const s = buildFallbackSpec('a.ts', { score: 1, type: 'healthy', commits90d: 0 })
    expect(s.design).toContain('Lines of code: unknown')
    expect(s.design).toContain('TODO count: 0')
  })
})
