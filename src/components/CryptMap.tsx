'use client'

import { memo, useEffect, useMemo, useRef, type MutableRefObject } from 'react'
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

type ChamberData = { name: string }
type FileData = {
  node: CryptNode
  dimmed: boolean
  clickRef: MutableRefObject<((node: CryptNode) => void) | undefined>
}
type ChamberFlowNode = Node<ChamberData, 'chamber'>
type FileFlowNode = Node<FileData, 'file'>

const TYPE_COLOR: Record<HauntingType, string> = {
  ghost: '#00E5FF',
  'cursed-relic': '#FF6B2B',
  tombstone: '#F59E0B',
  healthy: '#8B5CF6',
}

const TYPE_STYLE: Record<HauntingType, string> = {
  ghost: 'border-ghost shadow-[0_0_14px_2px_rgba(0,229,255,0.5)] crypt-ghost-anim',
  'cursed-relic': 'border-cursed shadow-[0_0_12px_2px_rgba(255,107,43,0.5)] crypt-cursed-anim',
  tombstone: 'border-tomb',
  healthy: 'border-healthy',
}

const ChamberNode = memo(function ChamberNode({ data }: NodeProps<ChamberFlowNode>) {
  return (
    <div className="h-full w-full rounded-lg border border-white/10 bg-[#151320]">
      <div className="flex h-9 items-center border-b border-white/10 px-4 font-mono text-xs text-[#F4F1EA]/80">
        {data.name}
      </div>
    </div>
  )
})

const FileNode = memo(function FileNode({ data }: NodeProps<FileFlowNode>) {
  const { node, dimmed, clickRef } = data
  const base = node.path.split('/').pop() ?? node.path
  const activate = () => clickRef.current?.(node)
  return (
    <div
      role="button"
      tabIndex={0}
      title={node.path}
      aria-label={`${node.type}: ${node.path}, score ${node.score}`}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          activate()
        }
      }}
      className={cn(
        'flex h-full w-full cursor-pointer flex-col justify-center rounded-md border-2 bg-[#0B0A10] px-3 font-mono text-[#F4F1EA] outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-[#F4F1EA]',
        TYPE_STYLE[node.type],
        dimmed ? 'opacity-20' : 'opacity-100',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs">{base}</span>
        {node.type === 'tombstone' && (
          <Badge className="shrink-0 border-tomb px-1.5 py-0 text-[10px] text-tomb">stale</Badge>
        )}
      </div>
      <span className="text-[11px] text-[#F4F1EA]">{node.score}</span>
    </div>
  )
})

const nodeTypes = { chamber: ChamberNode, file: FileNode }

export function CryptMap({
  data,
  highlightedIds,
  onNodeClick,
}: {
  data: CryptData
  highlightedIds?: Set<string> | null
  onNodeClick?: (node: CryptNode) => void
}) {
  const clickRef = useRef(onNodeClick)
  useEffect(() => {
    clickRef.current = onNodeClick
  }, [onNodeClick])

  const nodes = useMemo(() => {
    const { chambers, files } = layoutCrypt(data.nodes)
    const out: (ChamberFlowNode | FileFlowNode)[] = chambers.map((c) => ({
      id: c.id,
      type: 'chamber',
      position: { x: c.x, y: c.y },
      data: { name: c.name },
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
          clickRef,
        },
        style: { width: f.width, height: f.height },
        draggable: false,
        connectable: false,
        zIndex: 1,
      })
    }
    return out
  }, [data, highlightedIds])

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        forceColorMode="dark"
        fitView
        minZoom={0.05}
        proOptions={{ hideAttribution: true }}
      >
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) =>
            n.type === 'file'
              ? TYPE_COLOR[(n.data as FileData).node.type]
              : '#151320'
          }
          maskColor="rgba(11,10,16,0.7)"
          style={{ background: '#0B0A10' }}
        />
        <Controls showInteractive={false} />
        <Background color="#2a2840" gap={24} />
      </ReactFlow>
    </div>
  )
}
