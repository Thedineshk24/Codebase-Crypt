import type { CryptNode } from '@/types'

export const NODE_W = 180
export const NODE_H = 56
export const GAP = 16
export const PADDING = 20
export const HEADER_H = 36
export const CANVAS_WRAP = 2400
export const GUTTER = 40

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
    const width = cols * (NODE_W + GAP) - GAP + PADDING * 2
    const height = HEADER_H + rows * (NODE_H + GAP) - GAP + PADDING * 2

    if (cursorX > 0 && cursorX + width > CANVAS_WRAP) {
      cursorX = 0
      cursorY += rowHeight + GUTTER
      rowHeight = 0
    }

    const id = chamberId(name)
    chambers.push({ id, name, x: cursorX, y: cursorY, width, height })
    members.forEach((node, i) => {
      files.push({
        id: node.id,
        chamberId: id,
        node,
        x: PADDING + (i % cols) * (NODE_W + GAP),
        y: HEADER_H + PADDING + Math.floor(i / cols) * (NODE_H + GAP),
        width: NODE_W,
        height: NODE_H,
      })
    })

    cursorX += width + GUTTER
    rowHeight = Math.max(rowHeight, height)
  }

  return { chambers, files }
}
