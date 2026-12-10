'use client'

import React, { useState, useEffect } from 'react'
import {
    BarChart3,
    TrendingUp,
    Users,
    Zap,
    Globe,
    ArrowUpRight,
    ArrowDownRight,
    MousePointer2,
    Clock,
    Layout,
    RefreshCw,
    XCircle,
    HardDrive
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { DetailDrawer } from '@/components/ui/DetailDrawer'
import { AnalyticsDetailDrawerContent } from '@/components/AnalyticsDetailDrawer'
import { useAnalyticsStream } from '@/hooks/useRealtime'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function AnalyticsPage() {
    const { activeProject } = useProject()
    const [analytics, setAnalytics] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [range, setRange] = useState('24h')
    const [hoveredData, setHoveredData] = useState<any>(null)
    const [selectedLogId, setSelectedLogId] = useState<string | null>(null)
    const [selectedLogDetail, setSelectedLogDetail] = useState<any>(null)
    const [detailLoading, setDetailLoading] = useState(false)

    // Subscribe to real-time analytics updates
    const { newData: newRequests, metrics: realtimeMetrics, isConnected: rtConnected } = useAnalyticsStream(activeProject?.id || null)

    useEffect(() => {
        if (activeProject) {
            fetchAnalytics()
        }
    }, [activeProject, range])

    // Handle real-time updates from Socket.io - auto-merge new requests
    useEffect(() => {
        if (newRequests.length > 0 && analytics) {
            // Normalize new requests to include _id field
            const normalizedNewRequests = newRequests.map((nr: any) => ({
                ...nr,
                _id: nr.logId || nr._id
            }))

            // Filter out duplicates by checking _id
            const filtered = normalizedNewRequests.filter(nr =>
                !analytics?.recent_logs?.some((lr: any) => (lr._id || lr.logId) === nr._id)
            )

            if (filtered.length > 0) {
                setAnalytics((prev: any) => {
                    return {
                        ...prev,
                        recent_logs: [
                            ...filtered,
                            ...prev.recent_logs
                        ].slice(0, 50) // Keep last 50
                    }
                })
            }
        }
    }, [newRequests])

    // Handle real-time metrics updates - animate stat cards
    useEffect(() => {
        if (realtimeMetrics && analytics) {
            setAnalytics((prev: any) => ({
                ...prev,
                current: {
                    ...prev.current,
                    api_calls: realtimeMetrics.api_calls_recent || prev.current.api_calls,
                    failed_calls: realtimeMetrics.failed_calls_recent || prev.current.failed_calls,
                    avg_response_time_ms: realtimeMetrics.avg_response_time_ms || prev.current.avg_response_time_ms
                }
            }))
        }
    }, [realtimeMetrics])


    const fetchAnalytics = async () => {
        if (!activeProject?.id) return
        try {
            setLoading(true)
            const res = await apiSvc.getProjectAnalytics(activeProject.id, range)
            setAnalytics(res.data)
        } catch (error) {
            console.error('Failed to fetch analytics:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchLogDetail = async (logId: string) => {
        if (!activeProject?.id) return
        try {
            setDetailLoading(true)
            const res = await apiSvc.getApiRequestDetail(activeProject.id, logId)
            setSelectedLogDetail(res.data.log)
        } catch (error) {
            console.error('Failed to fetch log detail:', error)
            setSelectedLogDetail(null)
        } finally {
            setDetailLoading(false)
        }
    }

    const handleLogClick = (log: any) => {
        const logId = log._id || log.logId
        if (logId) {
            setSelectedLogId(logId)
            fetchLogDetail(logId)
        }
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <BarChart3 className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">Analytics</h2>
                <p className="text-[#666] max-w-sm mx-auto text-sm">Select a project to view production usage, performance metrics, and user growth.</p>
            </div>
        )
    }

    if (loading && !analytics) {
        return (
            <div className="flex flex-col items-center justify-center p-20 min-h-[60vh]">
                <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                <p className="text-xs font-black uppercase tracking-widest text-[#444]">Analyzing project data...</p>
            </div>
        )
    }

    const current = analytics?.current || {}
    const trend = analytics?.trend || []

    const stats = [
        { label: 'API Reqs', value: (current.api_calls || 0).toLocaleString(), icon: Zap, color: 'text-yellow-500' },
        { label: 'Failed Reqs', value: (current.failed_calls || 0).toLocaleString(), icon: XCircle, color: 'text-red-500', isError: (current.failed_calls > 0) },
        { label: 'End Users', value: (current.project_users || 0).toLocaleString(), icon: Users, color: 'text-blue-500' },
        { label: 'Data Store', value: `${((current.storage_bytes || 0) / (1024 * 1024)).toFixed(1)}MB`, icon: HardDrive, color: 'text-green-500' },
        { label: 'Resources', value: (current.resources_count || 0).toLocaleString(), icon: Layout, color: 'text-purple-500' },
    ]

    // Line Chart Helpers
    const chartHeight = 240
    const maxVal = Math.max(...trend.map((x: any) => x.count), 5)

    const points = trend.map((d: any, i: number) => {
        const x = (i / Math.max(1, trend.length - 1)) * 100
        const y = chartHeight - (d.count / maxVal) * chartHeight
        return { x, y, data: d }
    })

    const pathData = points.length > 0
        ? `M ${points.map((p: { x: number; y: number }) => `${p.x},${p.y}`).join(' L ')}`
        : ''

    const areaData = points.length > 0
        ? `${pathData} L 100,${chartHeight} L 0,${chartHeight} Z`
        : ''

    return (
        <div className="max-w-full lg:max-w-6xl mx-auto space-y-6 md:space-y-8 pt-4 pb-20 px-4 sm:px-6 md:px-0">
            <header className="flex flex-col sm:flex-row sm:items-start md:items-center justify-between gap-4">
                <div className="flex-1">
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Analytics</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Real-time usage and performance insights for <span className="text-white font-medium">{activeProject.name}</span>.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
                    <div className="flex bg-[#0a0a0a] border border-[#1f1f1f] p-1 rounded-lg">
                        {['24h', '7d', '30d'].map((r) => (
                            <button
                                key={r}
                                onClick={() => setRange(r)}
                                className={cn(
                                    "px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-md transition-all",
                                    range === r ? "bg-[#1f1f1f] text-white shadow-xl" : "text-[#444] hover:text-[#666]"
                                )}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                    {/* Real-time indicator */}
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg">
                        <div className={cn("w-2 h-2 rounded-full", rtConnected ? "bg-green-500 animate-pulse" : "bg-[#444]")} />
                        <span className="text-[10px] font-bold text-[#666] uppercase tracking-wider">
                            {rtConnected ? 'Live' : 'Offline'}
                        </span>
                    </div>
                    <button onClick={fetchAnalytics} className="p-2.5 border border-[#1f1f1f] rounded-lg text-[#444] hover:text-white transition-colors bg-[#0a0a0a]">
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {stats.map((stat, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="v-card p-6"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="text-[11px] font-bold text-[#444] uppercase tracking-wider">{stat.label}</h4>
                            <stat.icon className={cn("w-4 h-4 opacity-30")} />
                        </div>
                        <div className="flex items-baseline justify-between">
                            <p className="text-2xl font-bold">{stat.value}</p>
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 v-card !p-0 overflow-hidden border-[#1f1f1f]">
                    <div className="px-6 py-4 border-b border-[#1f1f1f] flex items-center justify-between bg-[#0a0a0a]">
                        <h3 className="text-sm font-bold flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-blue-500" />
                            Traffic Trend
                        </h3>
                        <div className="flex items-center gap-4 text-[10px] font-bold text-[#444] uppercase tracking-widest">
                            <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Success
                            </div>
                            <div className="flex items-center gap-1.5 text-red-500/50">
                                <div className="w-1.5 h-1.5 rounded-full bg-red-500" /> Errors
                            </div>
                        </div>
                    </div>

                    <div className="relative p-6 pt-10 h-[320px] overflow-hidden group/chart">
                        {trend.length > 0 ? (
                            <>
                                {/* Grid Lines */}
                                <div className="absolute inset-x-6 top-10 bottom-12 flex flex-col justify-between pointer-events-none">
                                    {[...Array(5)].map((_, i) => (
                                        <div key={i} className="w-full border-t border-[#111] relative">
                                            <span className="absolute -left-2 -top-1.5 text-[8px] font-bold text-[#222]">
                                                {Math.round(maxVal - (i * maxVal / 4))}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <svg className="w-full h-full" viewBox={`0 0 100 ${chartHeight}`} preserveAspectRatio="none">
                                    <defs>
                                        <linearGradient id="boxGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.1" />
                                        </linearGradient>
                                        <linearGradient id="boxGradientHover" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.9" />
                                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.3" />
                                        </linearGradient>
                                    </defs>

                                    {/* Slim Boxes */}
                                    {points.map((p: any, i: number) => {
                                        const barWidth = 0.5
                                        const successHeight = chartHeight - p.y
                                        const failHeight = (p.data.failed / maxVal) * chartHeight

                                        return (
                                            <g
                                                key={i}
                                                onMouseEnter={() => setHoveredData(p)}
                                                onMouseLeave={() => setHoveredData(null)}
                                                className="cursor-crosshair"
                                            >
                                                {/* Background Hover Area */}
                                                <rect
                                                    x={p.x - 2}
                                                    y="0"
                                                    width="4"
                                                    height={chartHeight}
                                                    fill="transparent"
                                                />

                                                {/* Success Box */}
                                                <motion.rect
                                                    initial={{ height: 0, y: chartHeight }}
                                                    animate={{ height: successHeight, y: p.y }}
                                                    transition={{ delay: i * 0.005, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                                    x={p.x - (barWidth / 2)}
                                                    width={barWidth}
                                                    fill="url(#boxGradient)"
                                                    className={cn(
                                                        "transition-all duration-300",
                                                        hoveredData?.data?._id === p.data._id ? "fill-[url(#boxGradientHover)]" : ""
                                                    )}
                                                />

                                                {/* Failure Box Overlay */}
                                                {p.data.failed > 0 && (
                                                    <motion.rect
                                                        initial={{ height: 0, y: chartHeight }}
                                                        animate={{ height: failHeight, y: p.y }}
                                                        transition={{ delay: i * 0.005 + 0.1, duration: 0.6 }}
                                                        x={p.x - (barWidth / 2)}
                                                        width={barWidth}
                                                        fill="#ef4444"
                                                        opacity="0.8"
                                                    />
                                                )}
                                            </g>
                                        )
                                    })}
                                </svg>

                                {/* Truly Responsive Edge-Aware HTML Tooltip */}
                                <AnimatePresence>
                                    {hoveredData && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            style={{
                                                position: 'absolute',
                                                left: `${hoveredData.x}%`,
                                                top: `${(hoveredData.y / chartHeight) * 100}%`,
                                            }}
                                            className="z-[100] pointer-events-none transition-all duration-200 ease-out"
                                        >
                                            <div
                                                className="bg-white text-black px-3 py-2 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white flex flex-col items-center min-w-[120px] relative transition-transform duration-200"
                                                style={{
                                                    transform: `translate(${hoveredData.x < 20 ? '0%' : hoveredData.x > 80 ? '-100%' : '-50%'
                                                        }, ${(hoveredData.y / chartHeight) < 0.2 ? '15px' : 'calc(-100% - 15px)'
                                                        })`
                                                }}
                                            >
                                                <div className="text-[9px] font-black uppercase opacity-40 tracking-tighter leading-none mb-1.5 bg-black/5 px-1.5 py-0.5 rounded">
                                                    {hoveredData.data._id}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[15px] font-black tracking-tighter leading-none">{hoveredData.data.count} REQS</span>
                                                    {hoveredData.data.failed > 0 && (
                                                        <span className="text-red-600 text-[10px] font-black px-1.5 py-0.5 bg-red-50 rounded">
                                                            {hoveredData.data.failed} ERR
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Dynamic Arrow */}
                                                <div
                                                    className="absolute w-2.5 h-2.5 bg-white rotate-45"
                                                    style={{
                                                        ...((hoveredData.y / chartHeight) < 0.2
                                                            ? { top: '-5px', borderLeft: '1px solid white', borderTop: '1px solid white' }
                                                            : { bottom: '-5px', borderRight: '1px solid white', borderBottom: '1px solid white' }
                                                        ),
                                                        ...(hoveredData.x < 20
                                                            ? { left: '15%' }
                                                            : hoveredData.x > 80
                                                                ? { right: '15%' }
                                                                : { left: '50%', transform: 'translateX(-50%) rotate(45deg)' }
                                                        )
                                                    }}
                                                />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* X-Axis Labels */}
                                <div className="absolute inset-x-6 bottom-4 flex justify-between text-[9px] font-black text-[#333] uppercase">
                                    {trend.filter((_: any, i: number) => i % Math.ceil(trend.length / 6) === 0).map((d: any, i: number) => (
                                        <span key={i}>{range === '24h' ? d._id.split(' ')[1] : d._id.split('-').slice(1).join('/')}</span>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#222] font-bold uppercase text-[10px] tracking-widest">
                                Insufficient data for trend visualization
                            </div>
                        )}
                    </div>
                </div>

                <div className="v-card !p-0 overflow-hidden border-[#1f1f1f]">
                    <div className="px-6 py-4 border-b border-[#1f1f1f] bg-[#0a0a0a]">
                        <h3 className="text-sm font-bold flex items-center gap-2">
                            <Layout className="w-4 h-4 text-[#666]" />
                            Resource Health
                        </h3>
                    </div>
                    <div className="p-6 space-y-4">
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-[#444] uppercase">Database Sync</span>
                                <span className="text-[10px] font-bold text-green-500 text-right">Optimal</span>
                            </div>
                            <div className="h-1 bg-[#111] rounded-full overflow-hidden">
                                <div className="h-full bg-green-500 w-full opacity-30" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-[#444] uppercase">API Latency (Avg)</span>
                                <span className="text-[10px] font-bold text-blue-500 text-right">{Math.round(current.avg_response_time_ms || 0)}ms</span>
                            </div>
                            <div className="h-1 bg-[#111] rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-500 opacity-30 transition-all duration-1000"
                                    style={{ width: `${Math.min(100, ((current.avg_response_time_ms || 0) / 500) * 100)}%` }}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-[#444] uppercase">Max Response</span>
                                <span className="text-[10px] font-bold text-purple-500 text-right">{Math.round(current.max_response_time_ms || 0)}ms</span>
                            </div>
                            <div className="h-1 bg-[#111] rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-purple-500 opacity-30 transition-all duration-1000"
                                    style={{ width: `${Math.min(100, ((current.max_response_time_ms || 0) / 1000) * 100)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div >

            {/* Recent API Activity */}
            < div className="v-card !p-0 overflow-hidden border-[#1f1f1f]" >
                <div className="px-6 py-4 border-b border-[#1f1f1f] flex items-center justify-between bg-[#0a0a0a]">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#666]" />
                        Recent API Activity
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="bg-[#050505] border-b border-[#1f1f1f]">
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Time</th>
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Method</th>
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Path</th>
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Lat.</th>
                                <th className="px-6 py-3 font-bold text-[10px] text-[#444] uppercase tracking-wider">Client</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1f1f1f]">
                            {analytics?.recent_logs?.length > 0 ? analytics.recent_logs.map((log: any, i: number) => (
                                <tr
                                    key={log._id || log.logId || i}
                                    onClick={() => handleLogClick(log)}
                                    className="hover:bg-[#ffffff03] transition-colors cursor-pointer"
                                >
                                    <td className="px-6 py-3 whitespace-nowrap text-[#666] text-[11px] font-medium">
                                        {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={cn(
                                            "px-1.5 py-0.5 rounded-[2px] text-[10px] font-black uppercase",
                                            log.method === 'GET' ? "bg-blue-500/10 text-blue-500" :
                                                log.method === 'POST' ? "bg-green-500/10 text-green-500" :
                                                    log.method === 'DELETE' ? "bg-red-500/10 text-red-500" : "bg-yellow-500/10 text-yellow-500"
                                        )}>
                                            {log.method}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 font-mono text-[11px] text-[#888] max-w-[200px] truncate">
                                        {log.path}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={cn(
                                            "text-[12px] font-bold",
                                            log.status_code >= 400 ? "text-red-500" : "text-green-500"
                                        )}>
                                            {log.status_code}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 text-[#666] text-[12px]">
                                        {log.response_time_ms}ms
                                    </td>
                                    <td className="px-6 py-3 text-[#444] text-[10px] truncate max-w-[120px]" title={log.ip}>
                                        {log.ip}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={6} className="px-6 py-10 text-center text-[#333] font-black uppercase text-[10px] tracking-widest">
                                        No recent activity detected
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div >

            <DetailDrawer
                isOpen={!!selectedLogId}
                onClose={() => {
                    setSelectedLogId(null)
                    setSelectedLogDetail(null)
                }}
                title="API Request Details"
                subtitle={selectedLogDetail ? `${selectedLogDetail.method} ${selectedLogDetail.path}` : undefined}
                loading={detailLoading}
                error={selectedLogDetail === null && !detailLoading ? 'Failed to load details' : undefined}
            >
                {selectedLogDetail && <AnalyticsDetailDrawerContent log={selectedLogDetail} />}
            </DetailDrawer>
        </div >
    )
}


