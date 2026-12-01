import { cppDetector } from './cpp'
import { dartDetector } from './dart'
import { goDetector } from './go'
import { jsDetector } from './js'
import { namesDetector } from './names'
import { phpDetector } from './php'
import { pythonDetector } from './python'
import { rubyDetector } from './ruby'
import { rustDetector } from './rust'
import type { ReferenceDetector } from './types'

/** Every registered detector. Order does not matter; a file can be scanned by more than one. */
export const DETECTORS: readonly ReferenceDetector[] = [
  jsDetector,
  pythonDetector,
  goDetector,
  rustDetector,
  phpDetector,
  dartDetector,
  rubyDetector,
  cppDetector,
  namesDetector,
]

export function scansSource(path: string, detectors: readonly ReferenceDetector[] = DETECTORS): boolean {
  return detectors.some(d => d.scans(path))
}
