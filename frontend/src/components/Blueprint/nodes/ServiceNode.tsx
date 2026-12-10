'use client'

import React, { memo } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { Shield, Lock } from 'lucide-react'

const BlueprintServiceNode = ({ data, selected }: NodeProps) => {
    return (
        <div className={`relative px-6 py-5 min-w-[240px] bg-black border shadow-[0_20px_60px_rgba(0,0,0,0.9)] rounded-[2rem] transition-all overflow-hidden ${selected ? 'border-blue-500/50' : 'border-[#1f1f1f] hover:border-[#333]'
            }`}>
            {/* Inner Ring Glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center text-center">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 transition-all ${selected ? 'bg-blue-500/10 border border-blue-500/30' : 'bg-[#0a0a0a] border border-[#1f1f1f]'
                    }`}>
                    <Shield className={`w-7 h-7 ${selected ? 'text-blue-400' : 'text-[#444]'}`} />
                </div>

                <h3 className="text-[16px] font-black text-white tracking-widest uppercase mb-1">{data.label as string}</h3>
                <p className="text-[10px] font-bold text-[#444] uppercase tracking-tighter max-w-[160px]">
                    {data.description as string}
                </p>

                <div className="mt-6 flex items-center gap-1.5 px-3 py-1 bg-blue-500/5 border border-blue-500/10 rounded-full">
                    <Lock className="w-2.5 h-2.5 text-blue-400/60" />
                    <span className="text-[9px] font-black text-blue-400/60 uppercase tracking-widest">Active Security</span>
                </div>
            </div>

            <Handle
                type="target"
                position={Position.Top}
                className="!w-2 !h-2 !bg-blue-500 !border-0 !top-[-4px]"
            />
            <Handle
                type="target"
                position={Position.Bottom}
                className="!w-2 !h-2 !bg-blue-500 !border-0 !bottom-[-4px]"
            />
            <Handle
                type="target"
                position={Position.Left}
                className="!w-2 !h-2 !bg-blue-500 !border-0 !left-[-4px]"
            />
            <Handle
                type="target"
                position={Position.Right}
                className="!w-2 !h-2 !bg-blue-500 !border-0 !right-[-4px]"
            />
        </div>
    )
}

export default memo(BlueprintServiceNode)
