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

interface AuditLogDetailDrawerContentProps {
    log: any
}

const getActionColor = (action: string): string => {
    if (action.startsWith('create')) return 'bg-green-500/10 text-green-500'
    if (action.startsWith('delete')) return 'bg-red-500/10 text-red-500'
    if (action.startsWith('update')) return 'bg-orange-500/10 text-orange-500'
    return 'bg-blue-500/10 text-blue-500'
}

const getActionIcon = (action: string): string => {
    if (action.startsWith('create')) return '✨'
    if (action.startsWith('delete')) return '🗑️'
    if (action.startsWith('update')) return '✏️'
    return '👁️'
}

export const AuditLogDetailDrawerContent: React.FC<AuditLogDetailDrawerContentProps> = ({ log }) => {
    const [copiedField, setCopiedField] = useState<string | null>(null)
    const { isDarkMode } = useTheme()

    // Theme-aware colors
    const bgCard = isDarkMode ? 'bg-[#0a0a0a]' : 'bg-gray-50'
    const borderCard = isDarkMode ? 'border-[#1f1f1f]' : 'border-gray-200'
    const textLabel = isDarkMode ? 'text-[#666]' : 'text-gray-500'
    const textValue = isDarkMode ? 'text-[#aaa]' : 'text-gray-700'
    const headingColor = isDarkMode ? 'text-[#888]' : 'text-gray-600'
    const iconColor = isDarkMode ? 'text-[#444]' : 'text-gray-400'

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
        link.download = `audit-log-${log._id}.json`
        link.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div className="space-y-6 text-sm">
            {/* Event Summary */}
            <section>
                <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Event Summary</h3>
                <div className="space-y-3">
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-2`}>Action</p>
                        <div className="flex items-center gap-2">
                            <span className="text-lg">{getActionIcon(log.action)}</span>
                            <span className={cn(
                                'px-3 py-1.5 rounded-lg text-sm font-bold uppercase tracking-tight',
                                getActionColor(log.action)
                            )}>
                                {log.action?.replace(/_/g, ' ')}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                            <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>Resource</p>
                            <p className={`text-sm font-medium ${textValue}`}>{log.resource}</p>
                        </div>
                        <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                            <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>Timestamp</p>
                            <p className={`text-[11px] ${textValue}`}>
                                {new Date(log.timestamp).toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Actor Information */}
            <section>
                <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Actor Information</h3>
                <div className="space-y-2">
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`text-[#666] text-[11px] uppercase tracking-wider mb-1`}>User</p>
                        <p className={`text-[12px] font-mono ${textValue}`}>
                            {log.details?.userEmail || log.actor || 'System'}
                        </p>
                    </div>
                    {log.ip && (
                        <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                            <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-1`}>IP Address</p>
                            <p className={`text-[12px] font-mono ${textValue}`}>{log.ip}</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Resource Details */}
            {log.resourceId && (
                <section>
                    <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Resource Details</h3>
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <p className={`${textLabel} text-[11px] uppercase tracking-wider mb-2`}>Resource ID</p>
                        <p className={`text-[12px] font-mono ${textValue} break-all`}>
                            {String(log.resourceId)}
                        </p>
                        <button
                            onClick={() => handleCopy(String(log.resourceId), 'resource-id')}
                            className={`mt-2 p-1 ${iconColor} hover:text-white transition-colors inline-block`}
                            title="Copy resource ID"
                        >
                            {copiedField === 'resource-id' ? (
                                <Check className="w-4 h-4 text-green-500" />
                            ) : (
                                <Copy className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                </section>
            )}

            {/* Event Details */}
            {log.details && Object.keys(log.details).length > 0 && (
                <section>
                    <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Event Details</h3>
                    <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                        <div className="flex items-center justify-between mb-2">
                            <p className={`text-[11px] font-bold ${textLabel} uppercase`}>Metadata</p>
                            <button
                                onClick={() => handleCopy(JSON.stringify(log.details, null, 2), 'details')}
                                className="p-1 text-[#444] hover:text-white transition-colors"
                                title="Copy details"
                            >
                                {copiedField === 'details' ? (
                                    <Check className="w-3.5 h-3.5 text-green-500" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                            </button>
                        </div>
                        <div className="max-h-[300px] overflow-auto">
                            <JsonViewer data={log.details} defaultExpanded={true} showCopyButton={true} />
                        </div>
                    </div>
                </section>
            )}

            {/* Full Event Log */}
            <section>
                <h3 className={`text-xs font-bold ${headingColor} uppercase tracking-wider mb-3`}>Full Event Data</h3>
                <div className={`${bgCard} border ${borderCard} rounded-lg p-3`}>
                    <div className="max-h-[300px] overflow-auto">
                        <JsonViewer
                            data={log}
                            defaultExpanded={false}
                            showCopyButton={false}
                        />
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

export default AuditLogDetailDrawerContent
