'use client'

import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { JsonViewer } from './ui/JsonViewer'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useTheme } from '@/context/ThemeContext'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface AnalyticsDetailDrawerContentProps {
    log: any
}

export const AnalyticsDetailDrawerContent: React.FC<AnalyticsDetailDrawerContentProps> = ({ log }) => {
    const [copiedField, setCopiedField] = useState<string | null>(null)
    const { isDarkMode } = useTheme()

    // Theme-aware colors
    const bgCard = isDarkMode ? 'bg-[#0a0a0a]' : 'bg-gray-50'
    const borderCard = isDarkMode ? 'border-[#1f1f1f]' : 'border-gray-200'
    const textLabel = isDarkMode ? 'text-[#666]' : 'text-gray-500'
    const textValue = isDarkMode ? 'text-[#aaa]' : 'text-gray-700'
    const iconColor = isDarkMode ? 'text-[#444]' : 'text-gray-400'
    const headingColor = isDarkMode ? 'text-[#888]' : 'text-gray-600'

    const handleCopy = (text: string, fieldName: string) => {
        navigator.clipboard.writeText(text)
        setCopiedField(fieldName)
        setTimeout(() => setCopiedField(null), 2000)
    }

    const handleExport = () => {
        const dataStr = JSON.stringify(log, null, 2)
        const dataBlob = new Blob([dataStr], { type: 'application/json' })
        const url = URL.createObjectURL(dataBlob)
        const link = document.createElement('a')
        link.href = url
        link.download = `api-request-${log._id}.json`
        link.click()
        URL.revokeObjectURL(url)
    }

    const isError = log.status_code >= 400
    const isResponseTruncated = log.response_body && String(log.response_body).length > 10 * 1024

    return (
        <div className="space-y-6 text-sm">
            {/* Request Summary */}
            <section>
                <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Request Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>Method</p>
                        <p className={cn(
                            'text-sm font-bold',
                            log.method === 'GET' ? 'text-blue-500' :
                                log.method === 'POST' ? 'text-green-500' :
                                    log.method === 'PUT' ? 'text-yellow-500' :
                                        log.method === 'DELETE' ? 'text-red-500' : 'text-[#888]'
                        )}>
                            {log.method}
                        </p>
                    </div>
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>Status</p>
                        <p className={cn(
                            'text-sm font-bold',
                            isError ? 'text-red-500' : 'text-green-500'
                        )}>
                            {log.status_code}
                        </p>
                    </div>
                    <div className={`col-span-2 ${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>Path</p>
                        <p className={`text-[12px] font-mono ${textValue} truncate`}>{log.path}</p>
                    </div>
                </div>
            </section>

            {/* Request Details */}
            <section>
                <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Request Details</h3>

                {/* Request Headers */}
                <div className={`${bgCard} border ${borderCard} rounded-lg p-3 mb-3`}>
                    <div className="flex items-center justify-between mb-2">
                        <p className={`text-[11px] font-bold ${textLabel} uppercase`}>Headers</p>
                        <button
                            onClick={() => handleCopy(JSON.stringify(log.request_headers || {}, null, 2), 'req-headers')}
                            className={`p-1 ${iconColor} hover:text-white transition-colors`}
                            title="Copy headers"
                        >
                            {copiedField === 'req-headers' ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>
                    </div>
                    {log.request_headers && Object.keys(log.request_headers).length > 0 ? (
                        <div className="space-y-1 text-[11px]">
                            {Object.entries(log.request_headers).map(([key, value]) => (
                                <div key={key} className={`flex justify-between ${textLabel}`}>
                                    <span className="text-blue-400">{key}:</span>
                                    <span className={`${textValue} text-right truncate max-w-xs`}>{String(value)}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className={`${textLabel} italic`}>No headers</p>
                    )}
                </div>

                {/* Request Body */}
                {log.request_body && (
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <div className="flex items-center justify-between mb-2">
                            <p className={`text-[11px] font-bold ${textLabel} uppercase`}>Body</p>
                            <button
                                onClick={() => handleCopy(JSON.stringify(log.request_body, null, 2), 'req-body')}
                                className={`p-1 ${iconColor} hover:text-white transition-colors`}
                                title="Copy body"
                            >
                                {copiedField === 'req-body' ? (
                                    <Check className="w-3.5 h-3.5 text-green-500" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                            </button>
                        </div>
                        <div className="max-h-[200px] overflow-auto">
                            <JsonViewer data={log.request_body} defaultExpanded={false} showCopyButton={false} />
                        </div>
                    </div>
                )}
            </section>

            {/* Response Details */}
            <section>
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider mb-3">Response Details</h3>

                {/* Response Headers */}
                <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg p-3 mb-3">
                    <div className="flex items-center justify-between mb-2">
                        <p className={`text-[11px] font-bold ${textLabel} uppercase`}>Headers</p>
                        <button
                            onClick={() => handleCopy(JSON.stringify(log.response_headers || {}, null, 2), 'res-headers')}
                            className={`p-1 ${iconColor} hover:text-white transition-colors`}
                            title="Copy headers"
                        >
                            {copiedField === 'res-headers' ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>
                    </div>
                    {log.response_headers && Object.keys(log.response_headers).length > 0 ? (
                        <div className="space-y-1 text-[11px]">
                            {Object.entries(log.response_headers).map(([key, value]) => (
                                <div key={key} className="flex justify-between text-[#666]">
                                    <span className="text-blue-400">{key}:</span>
                                    <span className="text-[#aaa] text-right truncate max-w-xs">{String(value)}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className={`${textLabel} italic`}>No headers</p>
                    )}
                </div>

                {/* Response Body */}
                {log.response_body && (
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <p className={`text-[11px] font-bold ${textLabel} uppercase`}>Body</p>
                                {isResponseTruncated && (
                                    <span className="text-[10px] bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded">
                                        TRUNCATED
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={() => handleCopy(JSON.stringify(log.response_body, null, 2), 'res-body')}
                                className={`p-1 ${iconColor} hover:text-white transition-colors`}
                                title="Copy body"
                            >
                                {copiedField === 'res-body' ? (
                                    <Check className="w-3.5 h-3.5 text-green-500" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                            </button>
                        </div>
                        <div className="max-h-[200px] overflow-auto">
                            <JsonViewer data={log.response_body} defaultExpanded={false} showCopyButton={false} />
                        </div>
                    </div>
                )}
            </section>

            {/* Client Info */}
            <section>
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider mb-3">Client Info</h3>
                <div className="space-y-2 text-[12px]">
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className="text-[#666] uppercase tracking-wider mb-1">IP Address</p>
                        <p className="text-[#aaa] font-mono">{log.ip || 'Unknown'}</p>
                    </div>
                    {log.user_agent && (
                        <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                            <p className="text-[#666] uppercase tracking-wider mb-1">User Agent</p>
                            <p className="text-[#aaa] text-[11px] break-all">{log.user_agent}</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Performance Metrics */}
            <section>
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider mb-3">Performance</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className="text-[#666] text-[11px] uppercase tracking-wider mb-1">Latency</p>
                        <p className="text-lg font-bold text-blue-500">{log.response_time_ms}ms</p>
                    </div>
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className="text-[#666] text-[11px] uppercase tracking-wider mb-1">Timestamp</p>
                        <p className="text-[11px] text-[#aaa]">
                            {new Date(log.timestamp).toLocaleString()}
                        </p>
                    </div>
                </div>
            </section>

            {/* Export Button */}
            <div className="pt-2">
                <button
                    onClick={handleExport}
                    className="w-full px-4 py-2 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-colors text-sm font-medium"
                >
                    Export as JSON
                </button>
            </div>
        </div>
    )
}

export default AnalyticsDetailDrawerContent
