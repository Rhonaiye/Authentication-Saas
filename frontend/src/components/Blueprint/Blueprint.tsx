'use client'

import React, { useState, useCallback, useEffect, useMemo } from 'react'
import {
    ReactFlow,
    Background,
    BackgroundVariant,
    Controls,
    Node,
    Edge,
    useNodesState,
    useEdgesState,
    Connection,
    addEdge,
    Panel,
    Position,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, LayoutTemplate, ZoomIn, ZoomOut, Maximize2, Shield, Lock, RotateCcw } from 'lucide-react'

import ModelNode from './nodes/ModelNode'
import ServiceNode from './nodes/ServiceNode'
import BlueprintEdge from './edges/BlueprintEdge'

const nodeTypes = {
    modelNode: ModelNode,
}

interface ProjectBlueprintProps {
    resources: any[]
}

const ProjectBlueprint = ({ resources }: ProjectBlueprintProps) => {
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])

    const buildBlueprint = useCallback(() => {
        // Resource Nodes distributed in columns
        const modelNodes: Node[] = resources.map((res, i) => {
            const isLeft = i % 2 === 0
            const row = Math.floor(i / 2)

            return {
                id: `res-${res._id}`,
                type: 'modelNode',
                position: {
                    x: isLeft ? 100 : 500,
                    y: 100 + row * 280,
                },
                data: {
                    label: res.displayName,
                    fields: res.fields || [],
                    fieldCount: res.fields?.length || 0,
                    rlsEnabled: res.rowLevelSecurity?.enabled,
                    lifecycleEnabled: true,
                },
                draggable: true,
            }
        })

        setNodes(modelNodes)
    }, [resources, setNodes])

    useEffect(() => {
        buildBlueprint()
    }, [resources, buildBlueprint])

    return (
        <div className="w-full h-full relative bg-[#050505] overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 blur-[120px] rounded-full pointer-events-none animate-pulse" />

            <ReactFlow
                nodes={nodes}
                onNodesChange={onNodesChange}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ padding: 0.1 }}
                proOptions={{ hideAttribution: true }}
                className="blueprint-canvas"
                minZoom={0.2}
                maxZoom={1}
                snapToGrid
                snapGrid={[20, 20]}
                edges={[]}
            />
        </div>
    )
}

export default ProjectBlueprint
