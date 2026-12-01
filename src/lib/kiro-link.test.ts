import { describe, expect, it } from 'vitest'
import { joinAbsolute, kiroOpenFileUrl, specFolder, writeSpecBundle, type SpecDirHandle } from './kiro-link'

describe('kiroOpenFileUrl', () => {
  it('builds a kiro://file URL for absolute paths', () => {
    expect(kiroOpenFileUrl('/Users/ada/repo/.kiro/specs/exorcise-a/requirements.md')).toBe(
      'kiro://file/Users/ada/repo/.kiro/specs/exorcise-a/requirements.md',
    )
    expect(kiroOpenFileUrl('C:\\src\\repo\\.kiro\\specs\\exorcise-a\\requirements.md')).toBe(
      'kiro://file/C:/src/repo/.kiro/specs/exorcise-a/requirements.md',
    )
  })

  it('rejects relative paths and other schemes', () => {
    expect(kiroOpenFileUrl('repo/requirements.md')).toBeNull()
    expect(kiroOpenFileUrl('https://kiro.dev/specs')).toBeNull()
    expect(kiroOpenFileUrl('')).toBeNull()
  })
})

describe('joinAbsolute', () => {
  it('appends spec segments', () => {
    expect(joinAbsolute('/Users/ada/repo', '.kiro', 'specs', 'requirements.md')).toBe(
      '/Users/ada/repo/.kiro/specs/requirements.md',
    )
    expect(joinAbsolute('D:\\work\\repo\\', '.kiro', 'specs')).toBe('D:\\work\\repo\\.kiro\\specs')
    expect(joinAbsolute('repo', 'a')).toBeNull()
  })
})

describe('writeSpecBundle', () => {
  it('writes the three spec files under .kiro/specs', async () => {
    const written = new Map<string, string>()
    const dir = (prefix: string): SpecDirHandle => ({
      async getDirectoryHandle(name) {
        return dir(prefix ? `${prefix}/${name}` : name)
      },
      async getFileHandle(name) {
        const path = `${prefix}/${name}`
        return {
          async createWritable() {
            return {
              async write(data: string) {
                written.set(path, data)
              },
              async close() {},
            }
          },
        }
      },
    })

    const folder = await writeSpecBundle(dir(''), 'checkout-ts', {
      requirements: 'req',
      design: 'des',
      tasks: 'task',
    })
    expect(folder).toBe(specFolder('checkout-ts'))
    expect(written.get('.kiro/specs/exorcise-checkout-ts/requirements.md')).toBe('req')
    expect(written.get('.kiro/specs/exorcise-checkout-ts/design.md')).toBe('des')
    expect(written.get('.kiro/specs/exorcise-checkout-ts/tasks.md')).toBe('task')
  })
})
