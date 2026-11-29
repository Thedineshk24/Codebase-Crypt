import { describe, it, expect } from 'vitest'
import { buildRepoContext } from './graph'
import { detectJs } from './js'
import { parseJsonc } from './jsonc'

function ctxOf(paths: string[], configs: Record<string, string> = {}) {
  return buildRepoContext([...paths, ...Object.keys(configs)], new Map(Object.entries(configs)))
}

const refsOf = (path: string, body: string, ctx: ReturnType<typeof ctxOf>) => detectJs(path, body, ctx).refs.sort()

describe('JS/TS detector: statement forms', () => {
  const ctx = ctxOf(['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts', 'src/e.ts', 'src/f.ts', 'src/g.ts', 'src/main.ts'])

  it('import … from', () => {
    expect(refsOf('src/main.ts', "import { x } from './a'", ctx)).toEqual(['src/a.ts'])
  })
  it('multi-line import and import type', () => {
    expect(refsOf('src/main.ts', "import {\n  x,\n  y,\n} from './a'\nimport type { T } from './b'", ctx)).toEqual(['src/a.ts', 'src/b.ts'])
  })
  it("side-effect import '…'", () => {
    expect(refsOf('src/main.ts', "import './c'", ctx)).toEqual(['src/c.ts'])
  })
  it('export … from and export * from', () => {
    expect(refsOf('src/main.ts', "export { x } from './d'\nexport * from './e'", ctx)).toEqual(['src/d.ts', 'src/e.ts'])
  })
  it('require()', () => {
    expect(refsOf('src/main.ts', "const f = require('./f')", ctx)).toEqual(['src/f.ts'])
  })
  it('dynamic import()', () => {
    expect(refsOf('src/main.ts', "const g = await import('./g')\nconst a = import(`./a`)", ctx)).toEqual(['src/a.ts', 'src/g.ts'])
  })
  it('ignores the file itself', () => {
    expect(refsOf('src/a.ts', "import './a'", ctx)).toEqual([])
  })
})

describe('JS/TS detector: resolution', () => {
  it('resolves relative paths with ../', () => {
    const ctx = ctxOf(['lib/util.js', 'src/deep/x.js'])
    expect(refsOf('src/deep/x.js', "require('../../lib/util')", ctx)).toEqual(['lib/util.js'])
  })

  it('tries every omitted extension', () => {
    const exts = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']
    for (const ext of exts) {
      const ctx = ctxOf([`src/mod${ext}`, 'src/main.ts'])
      expect(refsOf('src/main.ts', "import './mod'", ctx)).toEqual([`src/mod${ext}`])
    }
  })

  it('maps TS ESM .js specifiers to .ts files', () => {
    const ctx = ctxOf(['src/a.ts', 'src/main.ts'])
    expect(refsOf('src/main.ts', "import { a } from './a.js'", ctx)).toEqual(['src/a.ts'])
  })

  it('resolves directory index files', () => {
    const ctx = ctxOf(['src/components/index.tsx', 'src/main.ts'])
    expect(refsOf('src/main.ts', "import { Button } from './components'", ctx)).toEqual(['src/components/index.tsx'])
  })

  it("resolves require('..') through package.json main", () => {
    const ctx = ctxOf(['index.js', 'lib/express.js', 'test/app.js'], { 'package.json': '{"main": "lib/express.js"}' })
    expect(refsOf('test/app.js', "const express = require('..')", ctx)).toEqual(['lib/express.js'])
  })

  it('resolves tsconfig paths aliases (JSON with comments)', () => {
    const ctx = ctxOf(['src/lib/util.ts', 'src/app/x.ts'], {
      'tsconfig.json': `{
        // comment
        "compilerOptions": { /* block */ "paths": { "@/*": ["./src/*"], }, },
      }`,
    })
    expect(refsOf('src/app/x.ts', "import { u } from '@/lib/util'", ctx)).toEqual(['src/lib/util.ts'])
  })

  it('resolves jsconfig baseUrl imports', () => {
    const ctx = ctxOf(['src/components/Button.jsx', 'src/App.jsx'], {
      'jsconfig.json': '{"compilerOptions": {"baseUrl": "src"}}',
    })
    expect(refsOf('src/App.jsx', "import Button from 'components/Button'", ctx)).toEqual(['src/components/Button.jsx'])
  })

  it('follows relative tsconfig extends for paths', () => {
    const ctx = ctxOf(['packages/app/src/util.ts', 'packages/app/src/x.ts'], {
      'tsconfig.base.json': '{"compilerOptions": {"baseUrl": ".", "paths": {"~app/*": ["packages/app/src/*"]}}}',
      'packages/app/tsconfig.json': '{"extends": "../../tsconfig.base.json"}',
    })
    expect(refsOf('packages/app/src/x.ts', "import '~app/util'", ctx)).toEqual(['packages/app/src/util.ts'])
  })

  it('resolves workspace package specifiers in monorepos', () => {
    const ctx = ctxOf(['packages/shared/src/Foo.js', 'packages/shared/index.js', 'packages/app/x.js'], {
      'packages/shared/package.json': '{"name": "shared"}',
    })
    expect(refsOf('packages/app/x.js', "import a from 'shared'\nimport b from 'shared/src/Foo'", ctx)).toEqual([
      'packages/shared/index.js',
      'packages/shared/src/Foo.js',
    ])
  })

  it('treats bare package specifiers as external: neither resolved nor unresolved', () => {
    const ctx = ctxOf(['src/react.ts', 'src/fs.ts', 'src/main.ts'])
    const r = detectJs('src/main.ts', "import React from 'react'\nimport fs from 'node:fs'\nconst p = require('path')", ctx)
    expect(r.refs).toEqual([])
    expect(r.unresolved).toEqual([])
  })

  it('reports unresolved relative imports with same-named candidates', () => {
    const ctx = ctxOf(['src/main.ts', 'other/generated.ts'])
    const r = detectJs('src/main.ts', "import './generated'", ctx)
    expect(r.refs).toEqual([])
    expect(r.unresolved).toEqual([{ specifier: './generated', candidates: ['other/generated.ts'] }])
  })

  it('reports unconfigured @/ aliases as unresolved, not external', () => {
    const ctx = ctxOf(['src/lib/util.ts', 'src/main.ts'])
    const r = detectJs('src/main.ts', "import '@/lib/util'", ctx)
    expect(r.unresolved[0].candidates).toEqual(['src/lib/util.ts'])
  })

  it('treats dynamic imports with a static prefix as possibly targeting every file under it', () => {
    const ctx = ctxOf(['src/main.ts', 'src/locales/en.ts', 'src/locales/fr.ts', 'src/other.ts'])
    const r = detectJs('src/main.ts', 'const m = await import(`./locales/${lang}`)', ctx)
    expect(r.unresolved.flatMap(u => u.candidates).sort()).toEqual(['src/locales/en.ts', 'src/locales/fr.ts'])
  })

  it('counts other relative string literals that name a real file (jest.mock, new URL)', () => {
    const ctx = ctxOf(['src/main.ts', 'src/worker.js', 'src/dep.ts'])
    expect(refsOf('src/main.ts', "jest.mock('./dep')\nnew Worker(new URL('./worker.js', import.meta.url))", ctx)).toEqual([
      'src/dep.ts',
      'src/worker.js',
    ])
  })
})

describe('parseJsonc', () => {
  it('keeps // inside strings', () => {
    expect(parseJsonc('{"a": "http://x", // c\n}')).toEqual({ a: 'http://x' })
  })
  it('returns null on invalid JSON', () => {
    expect(parseJsonc('{nope')).toBeNull()
  })
})
