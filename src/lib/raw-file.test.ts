import { describe, it, expect } from 'vitest'
import { parseFile } from './raw-file'

describe('parseFile', () => {
  it('counts non-empty lines', () => {
    expect(parseFile('a\n\n  \nb\n').loc).toBe(2)
  })
  it('finds TODO/FIXME lines with 1-based numbers', () => {
    const r = parseFile('x\n// TODO: a\ny\n# fixme b')
    expect(r.todoCount).toBe(2)
    expect(r.todoLines.map(t => t.line)).toEqual([2, 4])
  })
  it('collects unique imports from import/require forms', () => {
    const r = parseFile("import a from 'x'\nconst b = require('y')\nimport 'z'\nimport c from 'x'")
    expect(r.imports.sort()).toEqual(['x', 'y', 'z'])
  })
  it('handles empty text', () => {
    expect(parseFile('')).toEqual({ loc: 0, todoCount: 0, todoLines: [], imports: [] })
  })
})
