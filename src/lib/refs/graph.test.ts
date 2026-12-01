import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { assessGhosts, buildRepoContext, computeReferenceGraph, type ScanCompleteness } from './graph'
import { ghostExclusion } from './exclusions'
import { scanReferences, SCAN_LIMIT, FETCH_CONCURRENCY } from './scan'
import { classifyFile, scoreFile } from '../scoring'

const FULL: ScanCompleteness = { sourceFiles: 0, scannedFiles: 0, scanLimit: SCAN_LIMIT, limitedBy: null }

/** Runs the pure pipeline end to end and classifies every file as old and untouched. */
function classifyAll(
  files: Record<string, string>,
  opts: { configs?: Record<string, string>; ages?: Record<string, number>; completeness?: ScanCompleteness } = {},
) {
  const configs = new Map(Object.entries(opts.configs ?? {}))
  const bodies = new Map(Object.entries(files))
  const ctx = buildRepoContext([...bodies.keys(), ...configs.keys()], configs)
  const graph = computeReferenceGraph(bodies, ctx)
  const all = new Map([...bodies, ...configs])
  const a = assessGhosts({ displayedPaths: [...bodies.keys()], ctx, bodies: all, graph, completeness: opts.completeness ?? FULL })
  const types = new Map<string, string>()
  for (const path of bodies.keys()) {
    const ageNorm = opts.ages?.[path] ?? 1
    const score = scoreFile({ churnNorm: 0, ageNorm, sizeNorm: 0, todoCount: 0 })
    types.set(path, classifyFile({
      score, churnNorm: 0, ageNorm, commits90d: 0, todoCount: 0, path,
      inboundRefs: a.inboundRefs.get(path), ghostEligible: a.ghostEligible.get(path),
    }))
  }
  return { ...a, types }
}

describe('Ghost rule end to end', () => {
  it('an old, unimported, eligible file is a Ghost (the rule is not vacuous)', () => {
    const { types, inboundRefs } = classifyAll({
      'src/used.ts': 'export const a = 1',
      'src/dead.ts': 'export const b = 2',
      'src/app.ts': "import { a } from './used'",
    })
    expect(types.get('src/dead.ts')).toBe('ghost')
    expect(types.get('src/used.ts')).not.toBe('ghost')
    expect(inboundRefs.get('src/used.ts')).toBe(1)
  })

  it('a file imported only by a test is not a Ghost', () => {
    const { types } = classifyAll({
      'lib/helper.js': 'module.exports = 1',
      'test/helper.test.js': "require('../lib/helper')",
    })
    expect(types.get('lib/helper.js')).not.toBe('ghost')
    expect(types.get('test/helper.test.js')).not.toBe('ghost')
  })

  it('files named in package.json main/bin/exports/scripts are never Ghosts', () => {
    const { ghostEligible } = classifyAll(
      { 'lib/server.js': '', 'cli/run.js': '', 'lib/sub.mjs': '', 'tasks/gen.js': '', 'lib/dead.js': '' },
      {
        configs: {
          'package.json': JSON.stringify({
            main: 'lib/server.js',
            bin: { run: './cli/run.js' },
            exports: { './sub': { import: './lib/sub.mjs' } },
            scripts: { gen: 'node tasks/gen.js --fast' },
          }),
        },
      },
    )
    expect(ghostEligible.get('lib/server.js')).toBe(false)
    expect(ghostEligible.get('cli/run.js')).toBe(false)
    expect(ghostEligible.get('lib/sub.mjs')).toBe(false)
    expect(ghostEligible.get('tasks/gen.js')).toBe(false)
    expect(ghostEligible.get('lib/dead.js')).toBe(true)
  })

  it('pyproject entry points and Procfile commands are never Ghosts', () => {
    const { ghostEligible } = classifyAll(
      { 'mypkg/__init__.py': '', 'mypkg/cli.py': '', 'mypkg/web.py': '', 'mypkg/dead.py': '' },
      {
        configs: {
          'pyproject.toml': '[project.scripts]\nmycli = "mypkg.cli:main"\n',
          Procfile: 'web: uvicorn mypkg.web:app --port $PORT',
        },
      },
    )
    expect(ghostEligible.get('mypkg/cli.py')).toBe(false)
    expect(ghostEligible.get('mypkg/web.py')).toBe(false)
    expect(ghostEligible.get('mypkg/dead.py')).toBe(true)
  })

  it('a file an unresolved import could point to is never a Ghost', () => {
    const { types } = classifyAll({
      'src/a.ts': "import '@/missing/thing'",
      'src/thing.ts': 'export {}',
    })
    expect(types.get('src/thing.ts')).not.toBe('ghost')
  })

  it('a file mentioned by name in another file is never a Ghost', () => {
    const { types } = classifyAll({
      'build.js': "const forks = { 'ReactFiberConfig.dom.js': true }",
      'src/ReactFiberConfig.dom.js': '',
    })
    expect(types.get('src/ReactFiberConfig.dom.js')).not.toBe('ghost')
  })

  it('a file in a language without a detector is never a Ghost', () => {
    const { types, ghostDetection } = classifyAll({ 'src/main.zig': 'pub fn main() void {}', 'src/util.zig': '', 'x.ts': '' })
    expect(types.get('src/util.zig')).not.toBe('ghost')
    expect(ghostDetection.status).toBe('full')
  })

  it('reports unsupported (with the language) when no displayed file has a detector', () => {
    const { ghostDetection, types } = classifyAll({ 'src/main.zig': '', 'src/a.zig': '', 'src/b.zig': '' })
    expect(ghostDetection).toEqual({ status: 'unsupported', language: 'Zig' })
    expect([...types.values()]).not.toContain('ghost')
  })

  it('a limited scan has no Ghosts and says why', () => {
    const { ghostDetection, types } = classifyAll(
      { 'src/dead.ts': '', 'src/app.ts': '' },
      { completeness: { sourceFiles: 900, scannedFiles: 400, scanLimit: 400, limitedBy: 'too_many_files' } },
    )
    expect(ghostDetection).toMatchObject({ status: 'limited', reason: 'too_many_files', sourceFiles: 900 })
    expect(types.get('src/dead.ts')).not.toBe('ghost')
  })
})

describe('ghostExclusion', () => {
  it.each([
    ['src/index.ts', 'entrypoint'],
    ['test/res.sendFile.js', 'test'],
    ['tests/test_main.py', 'test'],
    ['src/__tests__/a.ts', 'test'],
    ['spec/helper.rb', 'test'],
    ['src/a.test.ts', 'entrypoint'],
    ['pkg/foo_test.py', 'test'],
    ['pkg/test_foo.py', 'test'],
    ['pkg/foo_test.go', 'test'],
    ['conftest.py', 'test'],
    ['db/migrations/0001_init.py', 'migration'],
    ['scripts/release.js', 'script'],
    ['bin/cli.js', 'script'],
    ['examples/auth/index.js', 'entrypoint'],
    ['examples/auth/users.js', 'script'],
    ['example/x.js', 'script'],
    ['docs_src/tutorial001.py', 'script'],
    ['webpack.config.js', 'entrypoint'],
    ['.eslintrc.js', 'config'],
    ['setup.py', 'config'],
    ['src/types.d.ts', 'config'],
    ['app/api/route.ts', 'convention'],
  ])('%s → %s', (path, reason) => {
    expect(ghostExclusion(path)).toBe(reason)
  })

  it('plain library files are not excluded', () => {
    expect(ghostExclusion('lib/router/layer.js')).toBeNull()
    expect(ghostExclusion('fastapi/routing.py')).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// Property: for any generated file graph, a file another file imports is never a Ghost.
// ---------------------------------------------------------------------------

type Lang = 'ts' | 'py'
interface GenFile { lang: Lang; nested: boolean }

function pathOf(i: number, f: GenFile): string {
  if (f.lang === 'py') return f.nested ? `pkg/m${i}/__init__.py` : `pkg/m${i}.py`
  return f.nested ? `src/m${i}/index.ts` : `src/m${i}.ts`
}

function tsImport(fromPath: string, j: number, to: GenFile, form: number): string {
  const up = fromPath.split('/').length > 2 ? '../' : './'
  const specs = [`${up}m${j}`, to.nested ? `${up}m${j}/index` : `${up}m${j}.js`, `@/m${j}`]
  const s = specs[form % specs.length]
  const stmts = [
    `import { x${j} } from '${s}'`,
    `import '${s}'`,
    `export * from '${s}'`,
    `const m${j} = require('${s}')`,
    `const m${j} = await import('${s}')`,
    `export { default as d${j} } from "${s}"`,
  ]
  return stmts[form % stmts.length]
}

function pyImport(fromPath: string, j: number, form: number): string {
  const nestedFrom = fromPath.endsWith('/__init__.py')
  const rel = nestedFrom ? '..' : '.'
  const stmts = [
    `import pkg.m${j}`,
    `from pkg import m${j}`,
    `from pkg.m${j} import thing`,
    `from ${rel} import m${j}`,
    `from ${rel}m${j} import thing`,
    `import pkg.m${j} as alias${j}`,
  ]
  return stmts[form % stmts.length]
}

const graphArb = fc
  .array(fc.record({ lang: fc.constantFrom<Lang>('ts', 'py'), nested: fc.boolean() }), { minLength: 2, maxLength: 14 })
  .chain(files =>
    fc.record({
      files: fc.constant(files),
      edges: fc.array(
        fc.record({ from: fc.nat(files.length - 1), to: fc.nat(files.length - 1), form: fc.nat(30) }),
        { maxLength: 30 },
      ),
      ages: fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: files.length, maxLength: files.length }),
      commits: fc.array(fc.nat(2), { minLength: files.length, maxLength: files.length }),
    }),
  )

describe('property: a file that another file imports is never a Ghost', () => {
  it('holds for any generated JS/TS + Python file graph', () => {
    fc.assert(
      fc.property(graphArb, ({ files, edges, ages, commits }) => {
        const paths = files.map((f, i) => pathOf(i, f))
        const bodies = new Map<string, string>(paths.map(p => [p, '// body\n']))
        if (files.some(f => f.lang === 'py')) bodies.set('pkg/__init__.py', '')
        const imported = new Set<string>()
        for (const e of edges) {
          const from = files[e.from]
          const to = files[e.to]
          if (e.from === e.to || from.lang !== to.lang) continue
          const fromPath = paths[e.from]
          const stmt = from.lang === 'ts' ? tsImport(fromPath, e.to, to, e.form) : pyImport(fromPath, e.to, e.form)
          bodies.set(fromPath, bodies.get(fromPath) + stmt + '\n')
          imported.add(paths[e.to])
        }
        const configs = new Map([['tsconfig.json', '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }']])
        const ctx = buildRepoContext([...bodies.keys(), ...configs.keys()], configs)
        const graph = computeReferenceGraph(bodies, ctx)
        const all = new Map([...bodies, ...configs])
        const a = assessGhosts({ displayedPaths: [...bodies.keys()], ctx, bodies: all, graph, completeness: FULL })

        return [...bodies.keys()].every((path, i) => {
          const ageNorm = ages[i] ?? 1
          const commits90d = commits[i] ?? 0
          const score = scoreFile({ churnNorm: 0, ageNorm, sizeNorm: 0, todoCount: 0 })
          const type = classifyFile({
            score, churnNorm: 0, ageNorm, commits90d, todoCount: 0, path,
            inboundRefs: a.inboundRefs.get(path), ghostEligible: a.ghostEligible.get(path),
          })
          if (imported.has(path) && (a.inboundRefs.get(path) ?? 0) === 0) return false // resolver missed an import
          return !(imported.has(path) && type === 'ghost')
        })
      }),
      { numRuns: 300 },
    )
  })

  it('classifyFile never returns ghost when inboundRefs > 0', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 500 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.string(),
        (inboundRefs, ageNorm, churnNorm, path) => {
          const score = scoreFile({ churnNorm, ageNorm, sizeNorm: 0.5, todoCount: 0 })
          return classifyFile({ score, churnNorm, ageNorm, commits90d: 0, todoCount: 0, path, inboundRefs, ghostEligible: true }) !== 'ghost'
        },
      ),
    )
  })
})

// ---------------------------------------------------------------------------
// scanReferences (I/O shell) with an injected fetcher
// ---------------------------------------------------------------------------

describe('scanReferences', () => {
  it(`reads every source file when there are ≤${SCAN_LIMIT}, at most ${FETCH_CONCURRENCY} at a time`, async () => {
    const allPaths = Array.from({ length: 50 }, (_, i) => `src/f${i}.ts`).concat(['README.md', 'logo.png'])
    let inFlight = 0
    let peak = 0
    const fetched: string[] = []
    const r = await scanReferences({
      allPaths,
      displayedPaths: allPaths.slice(0, 10),
      treeTruncated: false,
      fetchBody: async p => {
        fetched.push(p)
        inFlight++
        peak = Math.max(peak, inFlight)
        await new Promise(res => setTimeout(res, 1))
        inFlight--
        return p === 'src/f0.ts' ? "import './f1'" : ''
      },
    })
    expect(fetched.filter(p => p.endsWith('.ts'))).toHaveLength(50)
    expect(fetched).not.toContain('logo.png')
    expect(peak).toBeLessThanOrEqual(FETCH_CONCURRENCY)
    expect(r.ghostDetection).toEqual({ status: 'full', scannedFiles: 50 })
    expect(r.inboundRefs.get('src/f1.ts')).toBe(1)
  })

  it(`over ${SCAN_LIMIT} source files: reads ${SCAN_LIMIT}, displayed first, and no file is Ghost-eligible`, async () => {
    const allPaths = Array.from({ length: 450 }, (_, i) => `src/f${i}.py`)
    const displayed = allPaths.slice(440)
    const fetched: string[] = []
    const r = await scanReferences({
      allPaths,
      displayedPaths: displayed,
      treeTruncated: false,
      fetchBody: async p => {
        fetched.push(p)
        return ''
      },
    })
    expect(fetched).toHaveLength(SCAN_LIMIT)
    for (const p of displayed) expect(fetched).toContain(p)
    expect(r.ghostDetection).toMatchObject({ status: 'limited', reason: 'too_many_files', sourceFiles: 450, scannedFiles: 400 })
    expect([...r.ghostEligible.values()].every(e => e === false)).toBe(true)
  })

  it('stops at the deadline and limits Ghost detection instead of waiting', async () => {
    const start = Date.now()
    const r = await scanReferences({
      allPaths: ['src/a.ts', 'src/b.ts'],
      displayedPaths: ['src/a.ts', 'src/b.ts'],
      treeTruncated: false,
      deadlineMs: 20,
      fetchBody: (p, signal) =>
        p === 'src/a.ts'
          ? new Promise(resolve => signal.addEventListener('abort', () => resolve(null)))
          : Promise.resolve(''),
    })
    expect(Date.now() - start).toBeLessThan(1000)
    expect(r.ghostDetection).toMatchObject({ status: 'limited', reason: 'fetch_failed' })
  })

  it('a failed body fetch limits Ghost detection', async () => {
    const r = await scanReferences({
      allPaths: ['src/a.ts', 'src/b.ts'],
      displayedPaths: ['src/a.ts', 'src/b.ts'],
      treeTruncated: false,
      fetchBody: async p => (p === 'src/a.ts' ? null : ''),
    })
    expect(r.ghostDetection).toMatchObject({ status: 'limited', reason: 'fetch_failed' })
    expect(r.ghostEligible.get('src/b.ts')).toBe(false)
  })
})
