import { jsDetector } from './js'
import { pythonDetector } from './python'
import type { ReferenceDetector } from './types'

/** Every registered detector. #17 and #18 add Go, Rust, PHP, Dart, Ruby, C/C++ and name search here. */
export const DETECTORS: readonly ReferenceDetector[] = [jsDetector, pythonDetector]

export function scansSource(path: string, detectors: readonly ReferenceDetector[] = DETECTORS): boolean {
  return detectors.some(d => d.scans(path))
}
