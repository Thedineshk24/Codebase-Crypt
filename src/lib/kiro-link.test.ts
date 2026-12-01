import { describe, expect, it } from 'vitest'
import {
  detectKiroDesktop,
  joinAbsolute,
  kiroOpenFileUrl,
  kiroRootPlaceholder,
  specFolder,
  writeSpecBundle,
  type SpecDirHandle,
} from './kiro-link'

describe('kiroOpenFileUrl', () => {
  it('builds a kiro://file URL for macOS, Linux, and Windows paths', () => {
    expect(kiroOpenFileUrl('/Users/ada/repo/.kiro/specs/exorcise-a/requirements.md')).toBe(
      'kiro://file/Users/ada/repo/.kiro/specs/exorcise-a/requirements.md',
    )
    expect(kiroOpenFileUrl('/home/ada/repo/.kiro/specs/exorcise-a/requirements.md')).toBe(
      'kiro://file/home/ada/repo/.kiro/specs/exorcise-a/requirements.md',
    )
    expect(kiroOpenFileUrl('/Volumes/Work/repo/.kiro/specs/exorcise-a/requirements.md')).toBe(
      'kiro://file/Volumes/Work/repo/.kiro/specs/exorcise-a/requirements.md',
    )
    expect(kiroOpenFileUrl('C:\\src\\repo\\.kiro\\specs\\exorcise-a\\requirements.md')).toBe(
      'kiro://file/C:/src/repo/.kiro/specs/exorcise-a/requirements.md',
    )
    expect(kiroOpenFileUrl('D:/work/repo/.kiro/specs/exorcise-a/requirements.md')).toBe(
      'kiro://file/D:/work/repo/.kiro/specs/exorcise-a/requirements.md',
    )
  })

  it('encodes spaces and accepts quotes, file URLs, and UNC paths', () => {
    expect(kiroOpenFileUrl('/Users/ada/My Repo/requirements.md')).toBe(
      'kiro://file/Users/ada/My%20Repo/requirements.md',
    )
    expect(kiroOpenFileUrl('"C:\\Users\\Ada\\My Repo\\requirements.md"')).toBe(
      'kiro://file/C:/Users/Ada/My%20Repo/requirements.md',
    )
    expect(kiroOpenFileUrl('file:///home/ada/repo/requirements.md')).toBe(
      'kiro://file/home/ada/repo/requirements.md',
    )
    expect(kiroOpenFileUrl('file:///C:/src/repo/requirements.md')).toBe(
      'kiro://file/C:/src/repo/requirements.md',
    )
    expect(kiroOpenFileUrl('\\\\fileserver\\share\\repo\\requirements.md')).toBe(
      'kiro://file//fileserver/share/repo/requirements.md',
    )
  })

  it('rejects relative paths and other schemes', () => {
    expect(kiroOpenFileUrl('repo/requirements.md')).toBeNull()
    expect(kiroOpenFileUrl('~/repo/requirements.md')).toBeNull()
    expect(kiroOpenFileUrl('https://kiro.dev/specs')).toBeNull()
    expect(kiroOpenFileUrl('')).toBeNull()
  })
})

describe('detectKiroDesktop', () => {
  it('maps each desktop Kiro ships to a path example', () => {
    expect(detectKiroDesktop({ platform: 'MacIntel', userAgent: 'Mozilla Macintosh' })).toBe('macos')
    expect(detectKiroDesktop({ platform: 'Win32', userAgent: 'Windows NT 10.0' })).toBe('windows')
    expect(detectKiroDesktop({ platform: 'Linux x86_64', userAgent: 'X11; Linux' })).toBe('linux')
    expect(detectKiroDesktop({ platform: 'Linux aarch64', userAgent: 'X11; Linux arm' })).toBe('linux')
    expect(kiroRootPlaceholder('macos')).toBe('/Users/you/repo')
    expect(kiroRootPlaceholder('windows')).toBe('C:\\Users\\you\\repo')
    expect(kiroRootPlaceholder('linux')).toBe('/home/you/repo')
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
