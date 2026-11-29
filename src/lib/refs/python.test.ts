import { describe, it, expect } from 'vitest'
import { buildRepoContext } from './graph'
import { detectPython } from './python'

const ctxOf = (paths: string[]) => buildRepoContext(paths)
const refsOf = (path: string, body: string, paths: string[]) => detectPython(path, body, ctxOf(paths)).refs.sort()

describe('Python detector', () => {
  const tree = [
    'app/__init__.py',
    'app/main.py',
    'app/db/__init__.py',
    'app/db/session.py',
    'app/utils.py',
    'app/routers/__init__.py',
    'app/routers/users.py',
  ]

  it('import a.b resolves the module and the package __init__ files it runs', () => {
    expect(refsOf('app/main.py', 'import app.db.session', tree)).toEqual(['app/__init__.py', 'app/db/__init__.py', 'app/db/session.py'])
  })

  it('import a as b, c', () => {
    expect(refsOf('app/main.py', 'import app.utils as u, app.db', tree)).toEqual(['app/__init__.py', 'app/db/__init__.py', 'app/utils.py'])
  })

  it('from a.b import c resolves to module.py', () => {
    expect(refsOf('app/main.py', 'from app.db.session import get_db', tree)).toEqual(['app/__init__.py', 'app/db/__init__.py', 'app/db/session.py'])
  })

  it('from pkg import submodule resolves package/__init__.py and the submodule', () => {
    expect(refsOf('app/main.py', 'from app.routers import users', tree)).toEqual(['app/__init__.py', 'app/routers/__init__.py', 'app/routers/users.py'])
  })

  it('parenthesised multi-line from-imports', () => {
    expect(refsOf('app/main.py', 'from app import (\n    utils,\n    main as m,\n)', tree)).toEqual(['app/__init__.py', 'app/utils.py'])
  })

  it('from . import x', () => {
    expect(refsOf('app/main.py', 'from . import utils', tree)).toEqual(['app/__init__.py', 'app/utils.py'])
  })

  it('from .mod import y', () => {
    expect(refsOf('app/db/__init__.py', 'from .session import Session', tree)).toEqual(['app/db/session.py'])
  })

  it('from ..pkg import y', () => {
    expect(refsOf('app/routers/users.py', 'from ..db import session', tree)).toEqual(['app/__init__.py', 'app/db/__init__.py', 'app/db/session.py'])
  })

  it('searches the src/ root', () => {
    const paths = ['src/mylib/__init__.py', 'src/mylib/core.py', 'tests/test_core.py']
    expect(refsOf('tests/test_core.py', 'from mylib.core import run', paths)).toEqual(['src/mylib/__init__.py', 'src/mylib/core.py'])
  })

  it('searches top-level package roots in monorepos', () => {
    const paths = ['libs/alpha/alpha/__init__.py', 'libs/alpha/alpha/x.py', 'services/api.py']
    expect(refsOf('services/api.py', 'import alpha.x', paths)).toEqual(['libs/alpha/alpha/__init__.py', 'libs/alpha/alpha/x.py'])
  })

  it('treats unknown third-party modules as external', () => {
    const r = detectPython('app/main.py', 'import requests\nfrom pydantic import BaseModel\nimport os.path', ctxOf(tree))
    expect(r.refs).toEqual([])
    expect(r.unresolved).toEqual([])
  })

  it('reports an unresolved import whose last segment matches a repo file stem', () => {
    const r = detectPython('app/main.py', 'from vendored.helpers import utils', ctxOf(tree))
    expect(r.unresolved).toEqual([{ specifier: 'vendored.helpers', candidates: ['app/utils.py'] }])
  })

  it('counts importlib.import_module and dotted settings strings', () => {
    const body = "importlib.import_module('app.utils')\nMIDDLEWARE = ['app.db.session.Middleware']"
    expect(refsOf('app/main.py', body, tree)).toEqual(['app/__init__.py', 'app/db/__init__.py', 'app/db/session.py', 'app/utils.py'])
  })
})
