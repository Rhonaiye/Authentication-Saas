'use client'

import React from 'react'
import { getBezierPath, EdgeProps, BaseEdge, EdgeLabelRenderer } from '@xyflow/react'

export default function BlueprintEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    selected,
}: EdgeProps) {
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    })

    const isRelation = data?.type === 'relationship'

    return (
        <>
            <BaseEdge
                path={edgePath}
                style={{
                    stroke: selected ? '#3b82f6' : '#1f1f1f',
                    strokeWidth: selected ? 3 : 2,
                    transition: 'stroke 0.2s',
                }}
            />

            {/* Pulsing glow line */}
            <path
                d={edgePath}
                fill="none"
                stroke={isRelation ? 'rgba(59, 130, 246, 0.4)' : 'rgba(255, 255, 255, 0.05)'}
                strokeWidth={selected ? 10 : 6}
                style={{
                    filter: 'blur(8px)',
                    opacity: selected ? 0.8 : 0.3,
                    transition: 'opacity 0.2s',
                }}
            />

            <EdgeLabelRenderer>
                <div
                    style={{
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        pointerEvents: 'all',
                    }}
                    className="flex flex-col items-center gap-1"
                >
                    <div className={`px-2 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-widest backdrop-blur-md transition-all ${selected
                            ? 'bg-blue-500 border-blue-400 text-white'
                            : 'bg-black/80 border-[#1f1f1f] text-[#444]'
                        }`}>
                        {data?.label as string || 'LINK'}
                    </div>
                </div>
            </EdgeLabelRenderer>
        </>
    )
}
