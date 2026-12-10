'use client'

import React, { useState, useEffect } from 'react'
import {
    FileText,
    Search,
    Clock,
    User,
    Activity,
    ChevronDown,
    Filter,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Info,
    Database
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { DetailDrawer } from '@/components/ui/DetailDrawer'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { AuditLogDetailDrawerContent } from '@/components/AuditLogDetailDrawer'
import { useAuditLogStream } from '@/hooks/useRealtime'
import { useIsMobile } from '@/hooks/useIsMobile'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function LogsPage() {
    const { activeProject } = useProject()
    const [searchQuery, setSearchQuery] = useState('')
    const [loading, setLoading] = useState(false)
    const [logs, setLogs] = useState<any[]>([])
    const [selectedLogId, setSelectedLogId] = useState<string | null>(null)
    const [selectedLogDetail, setSelectedLogDetail] = useState<any>(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [newLogCount, setNewLogCount] = useState(0)
    const isMobile = useIsMobile()

    // Subscribe to real-time audit log updates
    const { newData: newLogs, isConnected: rtConnected } = useAuditLogStream(activeProject?.id || null)

    useEffect(() => {
        if (activeProject) {
            fetchLogs()
        }
    }, [activeProject])

    // Handle real-time updates from Socket.io
    useEffect(() => {
        if (newLogs.length > 0) {
            // Prepend new logs to the logs array, avoiding duplicates
            setLogs(prev => [
                ...newLogs.filter(nl => !prev.some((l: any) => l._id === nl._id)),
                ...prev
            ])
            setNewLogCount(newLogs.length)
        }
    }, [newLogs])

    const fetchLogs = async () => {
        if (!activeProject?.id) return
        const projectId = activeProject.id
        try {
            setLoading(true)
            const res = await apiSvc.getProjectLogs(projectId)
            setLogs(res.data.logs || [])
        } catch (error) {
            console.error('Failed to fetch logs:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchLogDetail = async (logId: string) => {
        if (!activeProject?.id) return
        try {
            setDetailLoading(true)
            const res = await apiSvc.getAuditLogDetail(activeProject.id, logId)
            setSelectedLogDetail(res.data.log)
        } catch (error) {
            console.error('Failed to fetch log detail:', error)
            setSelectedLogDetail(null)
        } finally {
            setDetailLoading(false)
        }
    }

    const handleLogClick = (log: any) => {
        if (log._id) {
            setSelectedLogId(log._id)
            fetchLogDetail(log._id)
        }
    }

    const filteredLogs = logs.filter(log =>
        (log.action || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (log.details?.userEmail || log.actor || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (log.resource || '').toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Use BottomSheet on mobile, DetailDrawer on desktop
    const DrawerComponent = isMobile ? BottomSheet : DetailDrawer

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <FileText className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">Audit Logs</h2>
                <p className="text-[#666] max-w-sm mx-auto text-sm">Select a project to view its historical activity and audit history.</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20 px-4 sm:px-0">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Audit Logs</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Track every event and state change within <span className="text-white font-medium">{activeProject.name}</span>.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {/* Real-time indicator */}
                    <div className="flex items-center gap-2 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg px-3 py-1.5">
                        <div className={cn("w-2 h-2 rounded-full", rtConnected ? "bg-green-500 animate-pulse" : "bg-[#444]")} />
                        <span className="text-[10px] font-bold text-[#666] uppercase tracking-wider">
                            {rtConnected ? 'Live' : 'Offline'}
                        </span>
                    </div>
                    {/* New logs badge */}
                    {newLogCount > 0 && (
                        <motion.button
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            onClick={() => {
                                setNewLogCount(0)
                                window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                            className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-lg text-[10px] font-black text-blue-400 uppercase tracking-wider hover:bg-blue-500/20 transition-colors"
                        >
                            {newLogCount} new ↑
                        </motion.button>
                    )}
                </div>
            </header>

            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="relative w-full max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" />
                    <input
                        type="text"
                        placeholder="Filter by action, user, or entity..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="v-input pl-10 h-10 w-full"
                    />
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    <button
                        onClick={() => fetchLogs()}
                        className="p-2 bg-[#0a0a0a] border border-[#1f1f1f] rounded text-[#666] hover:text-white transition-colors"
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    </button>
                </div>
            </div>

            <div className="border border-[#1f1f1f] rounded-lg overflow-hidden bg-[#050505]">
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left min-w-[800px]">
                        <thead className="bg-[#0a0a0a] border-b border-[#1f1f1f]">
                            <tr>
                                <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Event</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Initiator</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Entity</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Timestamp</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-right"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1f1f1f]">
                            <AnimatePresence mode="popLayout">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-20 text-center">
                                            <RefreshCw className="w-8 h-8 text-[#1f1f1f] animate-spin mx-auto mb-4" />
                                            <p className="text-xs font-bold text-[#333] uppercase tracking-widest">Fetching Logs...</p>
                                        </td>
                                    </tr>
                                ) : filteredLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-20 text-center">
                                            <div className="flex flex-col items-center">
                                                <Activity className="w-10 h-10 text-[#222] mb-4" />
                                                <p className="text-[#444] text-sm">No activity logs found for this period.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <motion.tr
                                            layout
                                            key={log._id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            onClick={() => handleLogClick(log)}
                                            className="hover:bg-white/[0.02] transition-colors group cursor-pointer"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "w-8 h-8 rounded border flex items-center justify-center shrink-0 bg-blue-500/5 border-blue-500/10 text-blue-500"
                                                    )}>
                                                        <Activity className="w-3.5 h-3.5" />
                                                    </div>
                                                    <span className="text-sm font-bold text-white whitespace-nowrap uppercase tracking-tight">{log.action?.replace(/_/g, ' ')}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <User className="w-3.5 h-3.5 text-[#444]" />
                                                    <span className="text-[12px] font-medium text-[#888] truncate max-w-[150px]">{log.details?.userEmail || log.actor}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <code className="text-[10px] bg-[#111] px-2 py-0.5 rounded border border-[#1f1f1f] text-blue-400 font-mono">
                                                    {log.resource}
                                                </code>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-[12px] text-[#555] font-medium">
                                                    {new Date(log.timestamp).toLocaleString()}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-green-500">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    <span className="text-[10px] font-bold uppercase tracking-widest">
                                                        SUCCESS
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleLogClick(log)
                                                    }}
                                                    className="p-2 text-[#444] hover:text-blue-500 transition-colors"
                                                    title="View details"
                                                >
                                                    <Info className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    ))
                                )}
                            </AnimatePresence>
                        </tbody>
                    </table>
                </div>
            </div>

            <DrawerComponent
                isOpen={!!selectedLogId}
                onClose={() => {
                    setSelectedLogId(null)
                    setSelectedLogDetail(null)
                }}
                title="Audit Event Details"
                subtitle={selectedLogDetail ? `${selectedLogDetail.action?.replace(/_/g, ' ')} • ${selectedLogDetail.resource}` : undefined}
                loading={detailLoading}
                error={selectedLogDetail === null && !detailLoading ? 'Failed to load details' : undefined}
            >
                {selectedLogDetail && <AuditLogDetailDrawerContent log={selectedLogDetail} />}
            </DrawerComponent>
        </div>
    )
}
