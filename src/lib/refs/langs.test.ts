import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { assessGhosts, buildRepoContext, computeReferenceGraph, type ScanCompleteness } from './graph'
import { selectConfigFiles, SCAN_LIMIT } from './scan'
import { classifyFile, scoreFile } from '../scoring'

const FULL: ScanCompleteness = { sourceFiles: 0, scannedFiles: 0, scanLimit: SCAN_LIMIT, limitedBy: null }

function classifyAll(files: Record<string, string>, configs: Record<string, string> = {}) {
  const configMap = new Map(Object.entries(configs))
  const bodies = new Map(Object.entries(files))
  const ctx = buildRepoContext([...bodies.keys(), ...configMap.keys()], configMap)
  const graph = computeReferenceGraph(bodies, ctx)
  const all = new Map([...bodies, ...configMap])
  const a = assessGhosts({ displayedPaths: [...bodies.keys()], ctx, bodies: all, graph, completeness: FULL })
  const types = new Map<string, string>()
  for (const path of bodies.keys()) {
    const score = scoreFile({ churnNorm: 0, ageNorm: 1, sizeNorm: 0, todoCount: 0 })
    types.set(path, classifyFile({
      score, churnNorm: 0, ageNorm: 1, commits90d: 0, todoCount: 0, path,
      inboundRefs: a.inboundRefs.get(path), ghostEligible: a.ghostEligible.get(path),
    }))
  }
  return { ...a, types }
}

describe('Go packages', () => {
  const configs = { 'go.mod': 'module example.com/mod\n' }

  it('importing a package references every file in that directory, and package main is not a Ghost', () => {
    const { types } = classifyAll({
      'cmd/tool/run.go': 'package main\nimport "example.com/mod/pkg"\n',
      'pkg/used.go': 'package pkg\n',
      'pkg/also.go': 'package pkg\n',
      'other/dead.go': 'package other\n',
    }, configs)
    expect(types.get('pkg/used.go')).not.toBe('ghost')
    expect(types.get('pkg/also.go')).not.toBe('ghost')
    expect(types.get('cmd/tool/run.go')).not.toBe('ghost')
    expect(types.get('other/dead.go')).toBe('ghost')
  })

  it('without go.mod an import only excludes candidates', () => {
    const { types, ghostEligible } = classifyAll({
      'cmd/tool/run.go': 'package main\nimport "example.com/acme/pkg"\n',
      'pkg/used.go': 'package pkg\n',
      'other/dead.go': 'package other\n',
    })
    expect(ghostEligible.get('pkg/used.go')).toBe(false)
    expect(types.get('pkg/used.go')).not.toBe('ghost')
    expect(types.get('other/dead.go')).toBe('ghost')
  })
})

describe('Rust modules', () => {
  it('follows mod from lib.rs, then into the module directory', () => {
    const { types } = classifyAll({
      'src/lib.rs': 'mod live;\n',
      'src/live.rs': 'mod child;\n',
      'src/live/child.rs': 'pub fn f() {}\n',
      'src/dead.rs': 'pub fn unused() {}\n',
    })
    expect(types.get('src/lib.rs')).not.toBe('ghost')
    expect(types.get('src/live.rs')).not.toBe('ghost')
    expect(types.get('src/live/child.rs')).not.toBe('ghost')
    expect(types.get('src/dead.rs')).toBe('ghost')
  })

  it('honors #[path] and does not treat an inline mod as a file', () => {
    const { types, inboundRefs } = classifyAll({
      'src/lib.rs': '#[path = "elsewhere.rs"]\nmod renamed;\nmod inline { fn f() {} }\n',
      'src/elsewhere.rs': 'pub fn g() {}\n',
    })
    expect(inboundRefs.get('src/elsewhere.rs')).toBe(1)
    expect(types.get('src/elsewhere.rs')).not.toBe('ghost')
  })
})

describe('PHP, Dart, Ruby, and C/C++', () => {
  it('maps a PHP use through composer.json PSR-4', () => {
    const { types } = classifyAll({
      'src/Bar.php': '<?php\nuse App\\Service\\Foo;\n',
      'src/Service/Foo.php': '<?php\nnamespace App\\Service;\nclass Foo {}\n',
      'src/Dead.php': '<?php\nclass Dead {}\n',
    }, { 'composer.json': JSON.stringify({ autoload: { 'psr-4': { 'App\\': 'src/' } } }) })
    expect(types.get('src/Service/Foo.php')).not.toBe('ghost')
    expect(types.get('src/Dead.php')).toBe('ghost')
  })

  it('resolves a PHP require beside the file', () => {
    const { inboundRefs } = classifyAll({
      'lib/boot.php': "<?php\nrequire __DIR__ . '/kept.php';\n",
      'lib/kept.php': '<?php\n',
    })
    expect(inboundRefs.get('lib/kept.php')).toBe(1)
  })

  it('resolves Dart package and relative imports', () => {
    const { types } = classifyAll({
      'lib/app.dart': "import 'package:demo/kept.dart';\nimport 'dead_ref.dart';\n",
      'lib/kept.dart': 'class Kept {}\n',
      'lib/orphan.dart': 'class Orphan {}\n',
    }, { 'pubspec.yaml': 'name: demo\n' })
    expect(types.get('lib/kept.dart')).not.toBe('ghost')
    expect(types.get('lib/orphan.dart')).toBe('ghost')
  })

  it('resolves Ruby require_relative and require against lib/', () => {
    const { types } = classifyAll({
      'lib/boot.rb': "require_relative 'kept'\nrequire 'other/leaf'\n",
      'lib/kept.rb': 'module Kept; end\n',
      'lib/other/leaf.rb': 'module Leaf; end\n',
      'lib/dead.rb': 'module Dead; end\n',
    })
    expect(types.get('lib/kept.rb')).not.toBe('ghost')
    expect(types.get('lib/other/leaf.rb')).not.toBe('ghost')
    expect(types.get('lib/dead.rb')).toBe('ghost')
  })

  it('references a header from #include and never treats a .c file as a Ghost', () => {
    const { types } = classifyAll({
      'src/main_unit.c': '#include "kept.h"\n#include <compat/util.h>\n',
      'src/kept.h': '#pragma once\n',
      'include/compat/util.h': '#pragma once\n',
      'src/dead.h': '#pragma once\n',
    })
    expect(types.get('src/kept.h')).not.toBe('ghost')
    expect(types.get('include/compat/util.h')).not.toBe('ghost')
    expect(types.get('src/main_unit.c')).not.toBe('ghost')
    expect(types.get('src/dead.h')).toBe('ghost')
  })
})

describe('name search', () => {
  it('a Java type used in another file is not a Ghost, and an empty file never is', () => {
    const { types, ghostEligible } = classifyAll({
      'src/Foo.java': 'package acme;\npublic class Foo {}\n',
      'src/Bar.java': 'package acme;\npublic class Bar { Foo f; }\n',
      'src/Dead.java': 'package acme;\npublic class Dead {}\n',
      'src/Empty.java': 'package acme;\n',
    })
    expect(types.get('src/Foo.java')).not.toBe('ghost')
    expect(types.get('src/Dead.java')).toBe('ghost')
    expect(ghostEligible.get('src/Empty.java')).toBe(false)
    expect(types.get('src/Empty.java')).not.toBe('ghost')
  })

  it('matches Kotlin, C#, Swift, Scala, and Elixir names on word boundaries', () => {
    const { types } = classifyAll({
      'src/Widget.kt': 'class Widget\n',
      'src/App.kt': 'fun main() { val w = Widget() }\n',
      'src/Kept.cs': 'public class Kept {}\n',
      'src/App.cs': 'public class App { Kept k; }\n',
      'src/Row.swift': 'struct Row {}\n',
      'src/List.swift': 'struct List { var row: Row }\n',
      'src/Box.scala': 'class Box\n',
      'src/Use.scala': 'class Use { val b: Box = null }\n',
      'lib/user.ex': 'defmodule MyApp.User do\nend\n',
      'lib/call.ex': 'defmodule MyApp.Call do\n  def go, do: MyApp.User\nend\n',
      'src/Lonely.kt': 'class Lonely\n',
    })
    expect(types.get('src/Widget.kt')).not.toBe('ghost')
    expect(types.get('src/Kept.cs')).not.toBe('ghost')
    expect(types.get('src/Row.swift')).not.toBe('ghost')
    expect(types.get('src/Box.scala')).not.toBe('ghost')
    expect(types.get('lib/user.ex')).not.toBe('ghost')
    expect(types.get('src/Lonely.kt')).toBe('ghost')
  })

  it('does not treat a prefix of a name as a use', () => {
    const { types } = classifyAll({
      'src/User.java': 'public class User {}\n',
      'src/App.java': 'public class App { Username name; }\n',
    })
    expect(types.get('src/User.java')).toBe('ghost')
  })

  it('Rails controllers, jobs, mailers, and channels are never Ghosts', () => {
    const { ghostEligible, types } = classifyAll({
      'app/controllers/users_controller.rb': 'class UsersController; end\n',
      'app/jobs/sync_job.rb': 'class SyncJob; end\n',
      'app/mailers/note_mailer.rb': 'class NoteMailer; end\n',
      'app/channels/room_channel.rb': 'class RoomChannel; end\n',
      'app/models/orphan.rb': 'class Orphan; end\n',
    })
    expect(ghostEligible.get('app/controllers/users_controller.rb')).toBe(false)
    expect(ghostEligible.get('app/jobs/sync_job.rb')).toBe(false)
    expect(ghostEligible.get('app/mailers/note_mailer.rb')).toBe(false)
    expect(ghostEligible.get('app/channels/room_channel.rb')).toBe(false)
    expect(types.get('app/models/orphan.rb')).toBe('ghost')
  })

  it('a model named in routes.rb is not a Ghost', () => {
    const { types } = classifyAll({
      'app/models/invoice.rb': 'class Invoice; end\n',
      'app/models/orphan.rb': 'class Orphan; end\n',
    }, {
      'config/routes.rb': "get '/invoices', to: 'Invoice#show'\n",
    })
    expect(types.get('app/models/invoice.rb')).not.toBe('ghost')
    expect(types.get('app/models/orphan.rb')).toBe('ghost')
  })

  it('a Rails model named from another file is not a Ghost', () => {
    const { types } = classifyAll({
      'app/models/invoice.rb': 'class Invoice < ApplicationRecord; end\n',
      'app/models/account.rb': 'class Account; has_many :invoices; Invoice.total; end\n',
    })
    expect(types.get('app/models/invoice.rb')).not.toBe('ghost')
  })

  it('a class named in AndroidManifest.xml is not a Ghost', () => {
    const { types } = classifyAll({
      'src/MainActivity.java': 'public class MainActivity {}\n',
      'src/Dead.java': 'public class Dead {}\n',
    }, {
      'app/src/main/AndroidManifest.xml': '<activity android:name=".MainActivity"/>',
    })
    expect(types.get('src/MainActivity.java')).not.toBe('ghost')
    expect(types.get('src/Dead.java')).toBe('ghost')
  })

  it('a file named in a csproj is not a Ghost', () => {
    const { ghostEligible, types } = classifyAll({
      'src/Kept.cs': 'public class Kept {}\n',
      'src/Dead.cs': 'public class Dead {}\n',
    }, {
      'App.csproj': '<Compile Include="src/Kept.cs" />',
    })
    expect(ghostEligible.get('src/Kept.cs')).toBe(false)
    expect(types.get('src/Dead.cs')).toBe('ghost')
  })
})

describe('selectConfigFiles', () => {
  it('reads go.mod, composer.json, pubspec.yaml, manifests, routes, and csproj', () => {
    const picked = selectConfigFiles([
      'go.mod',
      'api/composer.json',
      'app/pubspec.yaml',
      'android/app/src/main/AndroidManifest.xml',
      'config/routes.rb',
      'src/App.csproj',
      'src/Main.java',
    ])
    expect(picked).toEqual(expect.arrayContaining([
      'go.mod',
      'api/composer.json',
      'app/pubspec.yaml',
      'android/app/src/main/AndroidManifest.xml',
      'config/routes.rb',
      'src/App.csproj',
    ]))
    expect(picked).not.toContain('src/Main.java')
  })
})

describe('property: a referenced file is never a Ghost', () => {
  it('holds for generated Go, Rust, PHP, Dart, Ruby, and C graphs', () => {
    const arb = fc.record({
      n: fc.integer({ min: 2, max: 5 }),
      edges: fc.array(fc.nat(20), { maxLength: 8 }),
    })
    fc.assert(
      fc.property(arb, ({ n, edges }) => {
        const files: Record<string, string> = {}
        const referenced = new Set<string>()

        files['cmd/tool/run.go'] = 'package main\n'
        for (let i = 0; i < n; i++) files[`p${i}/a.go`] = `package p${i}\n`
        for (const e of edges) {
          const target = e % n
          files['cmd/tool/run.go'] += `import "example.com/mod/p${target}"\n`
          referenced.add(`p${target}/a.go`)
        }

        files['src/lib.rs'] = ''
        for (let i = 0; i < n; i++) files[`src/m${i}.rs`] = ''
        for (const e of edges) {
          const target = e % n
          files['src/lib.rs'] += `mod m${target};\n`
          referenced.add(`src/m${target}.rs`)
        }

        files['src/Boot.php'] = '<?php\n'
        for (let i = 0; i < n; i++) files[`src/C${i}.php`] = `<?php\nclass C${i} {}\n`
        for (const e of edges) {
          const target = e % n
          files['src/Boot.php'] += `use App\\C${target};\n`
          referenced.add(`src/C${target}.php`)
        }

        files['lib/app.dart'] = ''
        for (let i = 0; i < n; i++) files[`lib/d${i}.dart`] = `class D${i} {}\n`
        for (const e of edges) {
          const target = e % n
          files['lib/app.dart'] += `import 'd${target}.dart';\n`
          referenced.add(`lib/d${target}.dart`)
        }

        files['lib/boot.rb'] = ''
        for (let i = 0; i < n; i++) files[`lib/r${i}.rb`] = `module R${i}; end\n`
        for (const e of edges) {
          const target = e % n
          files['lib/boot.rb'] += `require_relative 'r${target}'\n`
          referenced.add(`lib/r${target}.rb`)
        }

        files['src/unit.c'] = ''
        for (let i = 0; i < n; i++) files[`src/h${i}.h`] = '#pragma once\n'
        for (const e of edges) {
          const target = e % n
          files['src/unit.c'] += `#include "h${target}.h"\n`
          referenced.add(`src/h${target}.h`)
        }

        const { types, inboundRefs } = classifyAll(files, {
          'go.mod': 'module example.com/mod\n',
          'composer.json': JSON.stringify({ autoload: { 'psr-4': { 'App\\': 'src/' } } }),
          'pubspec.yaml': 'name: demo\n',
        })
        for (const path of referenced) {
          if ((inboundRefs.get(path) ?? 0) === 0) return false
          if (types.get(path) === 'ghost') return false
        }
        return true
      }),
      { numRuns: 40 },
    )
  })

  it('holds for generated Java declarations and uses', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 6 }),
        fc.array(fc.nat(30), { maxLength: 10 }),
        (n, edges) => {
          const files: Record<string, string> = {}
          const referenced = new Set<string>()
          for (let i = 0; i < n; i++) files[`src/C${i}.java`] = `public class C${i} {}\n`
          for (const e of edges) {
            const from = e % n
            const to = (e + 1) % n
            if (from === to) continue
            files[`src/C${from}.java`] += `class Use${to} { C${to} value; }\n`
            referenced.add(`src/C${to}.java`)
          }
          const { types, inboundRefs } = classifyAll(files)
          for (const path of referenced) {
            if ((inboundRefs.get(path) ?? 0) === 0) return false
            if (types.get(path) === 'ghost') return false
          }
          return true
        },
      ),
      { numRuns: 40 },
    )
  })
})
