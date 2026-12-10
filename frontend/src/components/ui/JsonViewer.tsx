'use client'

import React, { useState } from 'react'
import { Copy, Check, ChevronDown, ChevronRight } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface JsonViewerProps {
    data: any
    defaultExpanded?: boolean
    onCopy?: (text: string) => void
    showCopyButton?: boolean
}

interface JsonValueProps {
    data: any
    level: number
    onCopy?: (text: string) => void
    showCopyButton?: boolean
}

const JsonValue: React.FC<JsonValueProps> = ({ data, level, onCopy, showCopyButton }) => {
    const [expanded, setExpanded] = useState(level === 0)
    const [copied, setCopied] = useState(false)

    const handleCopy = () => {
        const text = JSON.stringify(data, null, 2)
        if (onCopy) {
            onCopy(text)
        } else {
            navigator.clipboard.writeText(text)
        }
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    // Handle null, undefined, boolean, number
    if (data === null) {
        return <span className="text-red-400">null</span>
    }

    if (data === undefined) {
        return <span className="text-red-400">undefined</span>
    }

    if (typeof data === 'boolean') {
        return <span className="text-orange-400">{String(data)}</span>
    }

    if (typeof data === 'number') {
        return <span className="text-green-400">{data}</span>
    }

    if (typeof data === 'string') {
        return <span className="text-yellow-400">"{data}"</span>
    }

    // Handle arrays
    if (Array.isArray(data)) {
        if (data.length === 0) {
            return <span className="text-[#888]">[]</span>
        }

        return (
            <div className="inline-block w-full">
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="p-0 hover:bg-[#1f1f1f] rounded transition-colors"
                    >
                        {expanded ? (
                            <ChevronDown className="w-4 h-4 text-[#666]" />
                        ) : (
                            <ChevronRight className="w-4 h-4 text-[#666]" />
                        )}
                    </button>
                    <span className="text-[#888]">[</span>
                    {!expanded && <span className="text-[#888] text-xs ml-1">{data.length} items</span>}
                    {!expanded && <span className="text-[#888]">]</span>}
                </div>
                {expanded && (
                    <div className="ml-4 border-l border-[#1f1f1f]">
                        {data.map((item, i) => (
                            <div key={i} className="py-1">
                                <span className="text-[#666]">[{i}]:</span>
                                <span className="ml-2">
                                    <JsonValue data={item} level={level + 1} onCopy={onCopy} showCopyButton={showCopyButton} />
                                </span>
                            </div>
                        ))}
                        <span className="text-[#888]">]</span>
                    </div>
                )}
            </div>
        )
    }

    // Handle objects
    if (typeof data === 'object') {
        const keys = Object.keys(data)
        if (keys.length === 0) {
            return <span className="text-[#888]">{'{}'}</span>
        }

        return (
            <div className="inline-block w-full">
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="p-0 hover:bg-[#1f1f1f] rounded transition-colors"
                    >
                        {expanded ? (
                            <ChevronDown className="w-4 h-4 text-[#666]" />
                        ) : (
                            <ChevronRight className="w-4 h-4 text-[#666]" />
                        )}
                    </button>
                    <span className="text-[#888]">{'{}'}</span>
                    {!expanded && showCopyButton && (
                        <button
                            onClick={handleCopy}
                            className="ml-2 p-1 text-[#666] hover:text-white transition-colors"
                            title="Copy"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>
                    )}
                </div>
                {expanded && (
                    <div className="ml-4 border-l border-[#1f1f1f]">
                        {keys.map((key) => (
                            <div key={key} className="py-1 flex items-start gap-2">
                                <div className="flex-shrink-0 flex items-start gap-2">
                                    <span className="text-blue-400">"{key}"</span>
                                    <span className="text-[#888]">:</span>
                                </div>
                                <div className="flex-1">
                                    <JsonValue
                                        data={data[key]}
                                        level={level + 1}
                                        onCopy={onCopy}
                                        showCopyButton={false}
                                    />
                                </div>
                                {showCopyButton && (
                                    <button
                                        onClick={() => {
                                            const text = JSON.stringify(data[key], null, 2)
                                            if (onCopy) {
                                                onCopy(text)
                                            } else {
                                                navigator.clipboard.writeText(text)
                                            }
                                            setCopied(true)
                                            setTimeout(() => setCopied(false), 2000)
                                        }}
                                        className="ml-2 p-1 text-[#666] hover:text-white transition-colors flex-shrink-0"
                                        title="Copy value"
                                    >
                                        {copied ? (
                                            <Check className="w-3.5 h-3.5 text-green-500" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                )}
                            </div>
                        ))}
                        <span className="text-[#888]">{'}'}</span>
                    </div>
                )}
            </div>
        )
    }

    return <span className="text-white">{String(data)}</span>
}

export const JsonViewer: React.FC<JsonViewerProps> = ({
    data,
    defaultExpanded = true,
    onCopy,
    showCopyButton = true
}) => {
    return (
        <div className="bg-[#050505] border border-[#1f1f1f] rounded-lg p-4 font-mono text-sm overflow-auto max-h-[400px]">
            {data === undefined || data === null ? (
                <span className="text-[#666]">No data</span>
            ) : (
                <JsonValue
                    data={data}
                    level={0}
                    onCopy={onCopy}
                    showCopyButton={showCopyButton}
                />
            )}
        </div>
    )
}

export default JsonViewer
