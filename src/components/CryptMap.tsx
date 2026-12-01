'use client'

import { memo, useMemo } from 'react'
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { layoutCrypt } from '@/lib/layout'
import type { CryptData, CryptNode, HauntingType } from '@/types'

type ChamberData = { name: string; revealIndex: number }
type FileData = {
  node: CryptNode
  dimmed: boolean
  selected: boolean
  exorcised: boolean
  animate: boolean
  revealIndex: number
  onActivate?: (node: CryptNode) => void
}
type ChamberFlowNode = Node<ChamberData, 'chamber'>
type FileFlowNode = Node<FileData, 'file'>

const TYPE_COLOR: Record<HauntingType, string> = {
  ghost: 'var(--color-spectral)',
  'cursed-relic': 'var(--color-ember)',
  tombstone: 'var(--color-moss)',
  healthy: 'var(--color-raised)',
}

const TYPE_STYLE: Record<HauntingType, string> = {
  ghost: 'border-spectral crypt-glow crypt-glow-spectral crypt-node-ghost',
  'cursed-relic': 'border-ember crypt-glow crypt-glow-ember crypt-node-cursed',
  tombstone: 'border-moss crypt-node-tombstone',
  healthy: 'border-bone/10',
}

const ChamberNode = memo(function ChamberNode({ data }: NodeProps<ChamberFlowNode>) {
  return (
    <div
      className="crypt-reveal-chamber h-full w-full rounded-xl border border-candle/15 bg-stone/95"
      style={{ ['--reveal-i' as string]: data.revealIndex }}
    >
      <div className="flex h-9 items-center border-b border-candle/10 bg-raised/60 px-4 font-mono text-xs tracking-[0.12em] text-ash uppercase">
        <span className="mr-2 inline-block size-1.5 rounded-full bg-candle/70" aria-hidden />
        {data.name}
      </div>
    </div>
  )
})

const FileNode = memo(function FileNode({ data }: NodeProps<FileFlowNode>) {
  const { node, dimmed, selected, exorcised, animate, revealIndex, onActivate } = data
  const base = node.path.split('/').pop() ?? node.path
  const activate = () => onActivate?.(node)
  const glow = Math.max(0.25, Math.min(1, node.score / 100))
  return (
    <div
      role="button"
      tabIndex={0}
      title={node.path}
      aria-label={`${exorcised ? 'Exorcised ' : ''}${node.type}: ${node.path}, score ${node.score}`}
      aria-pressed={selected}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          activate()
        }
      }}
      className={cn(
        'crypt-reveal-file relative flex h-full w-full cursor-pointer flex-col justify-center rounded-md border-2 bg-raised px-3 font-mono text-bone outline-none transition-[opacity,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-candle',
        TYPE_STYLE[node.type],
        animate && node.type === 'ghost' && 'crypt-ghost-anim',
        animate && node.type === 'cursed-relic' && 'crypt-cursed-anim',
        selected && 'ring-2 ring-candle ring-offset-2 ring-offset-void',
        exorcised && 'crypt-exorcised',
        dimmed ? 'opacity-20' : 'opacity-100',
      )}
      style={{
        ['--reveal-i' as string]: revealIndex,
        ['--glow-strength' as string]: String(glow),
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs">{base}</span>
        {exorcised ? (
          <Badge className="shrink-0 border-candle/50 px-1.5 py-0 text-[10px] text-candle">exorcised</Badge>
        ) : node.type === 'tombstone' ? (
          <Badge className="shrink-0 border-moss px-1.5 py-0 text-[10px] text-moss">stale</Badge>
        ) : null}
      </div>
      <span className="text-[11px] text-ash">{node.score}</span>
    </div>
  )
})

const nodeTypes = { chamber: ChamberNode, file: FileNode }

export function CryptMap({
  data,
  highlightedIds,
  selectedId,
  exorcisedIds,
  reveal,
  onNodeClick,
}: {
  data: CryptData
  highlightedIds?: Set<string> | null
  selectedId?: string | null
  exorcisedIds?: Set<string>
  /** When true, play the ~1.2s chamber→haunting reveal. */
  reveal?: boolean
  onNodeClick?: (node: CryptNode) => void
}) {
  const animateIds = useMemo(() => {
    const hauntings = data.nodes
      .filter((n) => n.type !== 'healthy')
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
    return new Set(hauntings.map((n) => n.id))
  }, [data.nodes])

  const scoreOrder = useMemo(() => {
    // Ascending score so the worst Haunting lights last (req 8.4).
    return [...data.nodes]
      .filter((n) => n.type !== 'healthy')
      .sort((a, b) => a.score - b.score || a.path.localeCompare(b.path))
      .map((n) => n.id)
  }, [data.nodes])

  const nodes = useMemo(() => {
    const { chambers, files } = layoutCrypt(data.nodes)
    const out: (ChamberFlowNode | FileFlowNode)[] = chambers.map((c, i) => ({
      id: c.id,
      type: 'chamber',
      position: { x: c.x, y: c.y },
      data: { name: c.name, revealIndex: i },
      width: c.width,
      height: c.height,
      style: { width: c.width, height: c.height },
      draggable: false,
      selectable: false,
      focusable: false,
      connectable: false,
      zIndex: 0,
    }))
    for (const f of files) {
      const hauntRank = scoreOrder.indexOf(f.node.id)
      out.push({
        id: f.id,
        type: 'file',
        parentId: f.chamberId,
        extent: 'parent',
        position: { x: f.x, y: f.y },
        data: {
          node: f.node,
          dimmed: !!highlightedIds && !highlightedIds.has(f.node.id),
          selected: selectedId === f.node.id,
          exorcised: !!exorcisedIds?.has(f.node.id),
          animate: animateIds.has(f.node.id),
          // Healthy files appear with chambers; Hauntings stagger by ascending score.
          revealIndex:
            f.node.type === 'healthy' ? 0 : hauntRank >= 0 ? chambers.length + hauntRank : chambers.length,
          onActivate: onNodeClick,
        },
        width: f.width,
        height: f.height,
        style: { width: f.width, height: f.height },
        draggable: false,
        connectable: false,
        zIndex: 1,
      })
    }
    return out
  }, [data, highlightedIds, selectedId, exorcisedIds, animateIds, scoreOrder, onNodeClick])

  return (
    <div className={cn('h-full w-full', reveal && 'crypt-revealing')}>
      <ReactFlow
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        zoomOnScroll
        zoomOnPinch
        panOnDrag
        fitView
        fitViewOptions={{ padding: 0.12 }}
        forceColorMode="dark"
        minZoom={0.05}
        proOptions={{ hideAttribution: true }}
      >
        <MiniMap
          pannable
          zoomable
          style={{
            right: 'max(0.75rem, env(safe-area-inset-right))',
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
          nodeColor={(n) =>
            n.type === 'file'
              ? TYPE_COLOR[(n.data as FileData).node.type]
              : 'var(--color-stone)'
          }
        />
        <Controls
          showInteractive={false}
          style={{
            left: 'max(0.75rem, env(safe-area-inset-left))',
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        />
        <Background color="var(--color-raised)" bgColor="var(--color-void)" gap={24} />
      </ReactFlow>
    </div>
  )
}
