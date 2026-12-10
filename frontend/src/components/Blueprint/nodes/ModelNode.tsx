'use client'

import React, { memo } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Database, Shield, Zap, Circle, ChevronRight } from 'lucide-react'
import { motion } from 'framer-motion'

const ModelNode = ({ data, selected }: NodeProps) => {
    return (
        <motion.div
            initial={{ y: 0 }}
            animate={{
                y: [0, -10, 0],
            }}
            transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut"
            }}
            className={`group relative w-[320px] bg-[#0a0a0a]/80 backdrop-blur-2xl border transition-all duration-500 rounded-[2.5rem] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] ${selected ? 'border-white/20 ring-1 ring-white/10 scale-[1.02]' : 'border-white/5 hover:border-white/10'
                }`}
        >
            {/* Soft Ambient Glow */}
            <div className={`absolute inset-0 rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-white/5 via-transparent to-transparent`} />

            <div className="relative z-10">
                <header className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-[0_8px_20px_rgba(255,255,255,0.1)] group-hover:scale-110 transition-transform duration-500">
                            <Database className="w-6 h-6 text-black" />
                        </div>
                        <div>
                            <h3 className="text-[17px] font-bold text-white tracking-tight">{data.label as string}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-[9px] font-black uppercase tracking-widest text-white/30">Schema 1.0</span>
                                <div className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {!!data.rlsEnabled && (
                            <div className="p-2 bg-white/5 rounded-full border border-white/5">
                                <Shield className="w-3 h-3 text-white/40" />
                            </div>
                        )}
                    </div>
                </header>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Attributes</span>
                        <span className="px-2 py-0.5 bg-white/5 rounded-md text-[9px] font-bold text-white/40 border border-white/5">{data.fieldCount as number} Total</span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto no-scrollbar pr-1">
                        {(data.fields as any[])?.slice(0, 6).map((f, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] border border-white/[0.03] group/item hover:bg-white/[0.05] transition-all">
                                <div className="flex items-center gap-3">
                                    <div className={`w-1.5 h-1.5 rounded-full ${f.required ? 'bg-white' : 'bg-white/10'}`} />
                                    <span className="text-[12px] font-medium text-white/70 group-hover/item:text-white transition-colors">{f.name}</span>
                                </div>
                                <span className="text-[9px] font-bold font-mono text-white/20 tracking-widest uppercase">{f.type}</span>
                            </div>
                        ))}
                    </div>

                    {((data.fields as any[])?.length || 0) > 6 && (
                        <div className="pt-2 text-center text-[10px] font-bold text-white/20 uppercase tracking-widest">
                            + {((data.fields as any[])?.length || 0) - 6} more fields
                        </div>
                    )}
                </div>

                <footer className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between opacity-40 group-hover:opacity-100 transition-opacity duration-500">
                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Open Endpoint</span>
                    <ChevronRight className="w-4 h-4 text-white/40 group-hover:translate-x-1 transition-transform" />
                </footer>
            </div>

            {/* Hidden handles to satisfy ReactFlow but visible:false doesn't work well for dragging sometimes */}
            <Handle type="source" position={Position.Bottom} className="!w-0 !h-0 !border-0 !opacity-0" />
            <Handle type="target" position={Position.Top} className="!w-0 !h-0 !border-0 !opacity-0" />
        </motion.div>
    )
}

export default memo(ModelNode)
