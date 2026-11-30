'use client'

import { memo, useEffect, useMemo } from 'react'
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesInitialized,
  useReactFlow,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { layoutCrypt } from '@/lib/layout'
import type { CryptData, CryptNode, HauntingType } from '@/types'

type ChamberData = { name: string }
type FileData = {
  node: CryptNode
  dimmed: boolean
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
  ghost: 'border-spectral crypt-glow crypt-glow-spectral crypt-ghost-anim crypt-node-ghost',
  'cursed-relic': 'border-ember crypt-glow crypt-glow-ember crypt-cursed-anim crypt-node-cursed',
  tombstone: 'border-moss crypt-node-tombstone',
  healthy: 'border-bone/10',
}

const ChamberNode = memo(function ChamberNode({ data }: NodeProps<ChamberFlowNode>) {
  return (
    <div className="h-full w-full rounded-xl border border-candle/15 bg-stone/95">
      <div className="flex h-9 items-center border-b border-candle/10 bg-raised/60 px-4 font-mono text-xs tracking-[0.12em] text-ash uppercase">
        <span className="mr-2 inline-block size-1.5 rounded-full bg-candle/70" aria-hidden />
        {data.name}
      </div>
    </div>
  )
})

const FileNode = memo(function FileNode({ data }: NodeProps<FileFlowNode>) {
  const { node, dimmed, onActivate } = data
  const base = node.path.split('/').pop() ?? node.path
  const activate = () => onActivate?.(node)
  return (
    <div
      role="button"
      tabIndex={0}
      title={node.path}
      aria-label={`${node.type}: ${node.path}, score ${node.score}`}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          activate()
        }
      }}
      className={cn(
        'relative flex h-full w-full cursor-pointer flex-col justify-center rounded-md border-2 bg-raised px-3 font-mono text-bone outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-candle',
        TYPE_STYLE[node.type],
        dimmed ? 'opacity-20' : 'opacity-100',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs">{base}</span>
        {node.type === 'tombstone' && (
          <Badge className="shrink-0 border-moss px-1.5 py-0 text-[10px] text-moss">stale</Badge>
        )}
      </div>
      <span className="text-[11px] text-ash">{node.score}</span>
    </div>
  )
})

const nodeTypes = { chamber: ChamberNode, file: FileNode }

/** Refit after nodes report dimensions — the `fitView` prop alone can race mount. */
function FitViewWhenReady() {
  const ready = useNodesInitialized()
  const { fitView } = useReactFlow()
  useEffect(() => {
    if (!ready) return
    let cancelled = false
    const run = () => {
      if (!cancelled) void fitView({ padding: 0.12, duration: 0 })
    }
    const a = requestAnimationFrame(() => {
      requestAnimationFrame(run)
    })
    const t = window.setTimeout(run, 50)
    return () => {
      cancelled = true
      cancelAnimationFrame(a)
      window.clearTimeout(t)
    }
  }, [ready, fitView])
  return null
}

export function CryptMap({
  data,
  highlightedIds,
  onNodeClick,
}: {
  data: CryptData
  highlightedIds?: Set<string> | null
  onNodeClick?: (node: CryptNode) => void
}) {
  const nodes = useMemo(() => {
    const { chambers, files } = layoutCrypt(data.nodes)
    const out: (ChamberFlowNode | FileFlowNode)[] = chambers.map((c) => ({
      id: c.id,
      type: 'chamber',
      position: { x: c.x, y: c.y },
      data: { name: c.name },
      // Explicit width/height so xyflow v13 treats nodes as measured (style alone is not enough).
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
      out.push({
        id: f.id,
        type: 'file',
        parentId: f.chamberId,
        extent: 'parent',
        position: { x: f.x, y: f.y },
        data: {
          node: f.node,
          dimmed: !!highlightedIds && !highlightedIds.has(f.node.id),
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
  }, [data, highlightedIds, onNodeClick])

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        forceColorMode="dark"
        minZoom={0.05}
        proOptions={{ hideAttribution: true }}
      >
        <FitViewWhenReady />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) =>
            n.type === 'file'
              ? TYPE_COLOR[(n.data as FileData).node.type]
              : 'var(--color-stone)'
          }
        />
        <Controls showInteractive={false} />
        <Background color="var(--color-raised)" bgColor="var(--color-void)" gap={24} />
      </ReactFlow>
    </div>
  )
}
