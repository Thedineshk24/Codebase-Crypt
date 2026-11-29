import JSZip from 'jszip'
import type { ExorciseSpec } from './exorcise-fallback'

/** Lowercase, non-alphanumerics → '-', collapsed and trimmed. */
export function slugify(path: string): string {
  return path.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export async function buildSpecZip(slug: string, spec: ExorciseSpec): Promise<Blob> {
  const zip = new JSZip()
  const dir = `.kiro/specs/exorcise-${slug}`
  zip.file(`${dir}/requirements.md`, spec.requirements)
  zip.file(`${dir}/design.md`, spec.design)
  zip.file(`${dir}/tasks.md`, spec.tasks)
  return zip.generateAsync({ type: 'blob' })
}
