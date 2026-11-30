import type { CryptNode } from '@/types'

export const NODE_W = 180
export const NODE_H = 56
export const GAP = 16
export const PADDING = 20
export const HEADER_H = 36
export const CANVAS_WRAP = 2400
export const GUTTER = 40

/** LOC → size multiplier, clamped 1×–1.6× (design-system / req 6.2). */
export function locScale(loc: number | undefined, maxLoc: number): number {
  if (!loc || loc <= 0 || maxLoc <= 0) return 1
  return 1 + 0.6 * Math.min(1, loc / maxLoc)
}

export interface ChamberBox {
  id: string
  name: string
  x: number
  y: number
  width: number
  height: number
}

export interface FileBox {
  id: string
  chamberId: string
  node: CryptNode
  /** Relative to the chamber's top-left corner. */
  x: number
  y: number
  width: number
  height: number
  /** 1–1.6 size multiplier from LOC. */
  scale: number
}

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export function chamberId(directory: string): string {
  return `chamber:${directory}`
}

export function layoutCrypt(nodes: CryptNode[]): { chambers: ChamberBox[]; files: FileBox[] } {
  const groups = new Map<string, CryptNode[]>()
  for (const node of nodes) {
    const list = groups.get(node.directory)
    if (list) list.push(node)
    else groups.set(node.directory, [node])
  }

  const maxLoc = Math.max(1, ...nodes.map((n) => n.metrics.loc ?? 0))

  const names = [...groups.keys()].sort(byString)
  const chambers: ChamberBox[] = []
  const files: FileBox[] = []

  let cursorX = 0
  let cursorY = 0
  let rowHeight = 0

  for (const name of names) {
    const members = [...groups.get(name)!].sort(
      (a, b) => byString(a.path, b.path) || byString(a.id, b.id),
    )
    const n = members.length
    const cols = Math.max(2, Math.ceil(Math.sqrt(n)))
    const rows = Math.ceil(n / cols)

    // Cell uses the largest scale in this chamber so variable LOC sizes never overlap.
    const scales = members.map((m) => locScale(m.metrics.loc, maxLoc))
    const cellScale = Math.max(1, ...scales)
    const cellW = NODE_W * cellScale
    const cellH = NODE_H * cellScale

    const width = cols * (cellW + GAP) - GAP + PADDING * 2
    const height = HEADER_H + rows * (cellH + GAP) - GAP + PADDING * 2

    if (cursorX > 0 && cursorX + width > CANVAS_WRAP) {
      cursorX = 0
      cursorY += rowHeight + GUTTER
      rowHeight = 0
    }

    const id = chamberId(name)
    chambers.push({ id, name, x: cursorX, y: cursorY, width, height })
    members.forEach((node, i) => {
      const scale = scales[i]
      const w = NODE_W * scale
      const h = NODE_H * scale
      const col = i % cols
      const row = Math.floor(i / cols)
      const cellX = PADDING + col * (cellW + GAP)
      const cellY = HEADER_H + PADDING + row * (cellH + GAP)
      files.push({
        id: node.id,
        chamberId: id,
        node,
        // Center the scaled node inside its cell.
        x: cellX + (cellW - w) / 2,
        y: cellY + (cellH - h) / 2,
        width: w,
        height: h,
        scale,
      })
    })

    cursorX += width + GUTTER
    rowHeight = Math.max(rowHeight, height)
  }

  return { chambers, files }
}
