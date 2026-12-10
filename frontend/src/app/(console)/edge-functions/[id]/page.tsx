'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import {
    ArrowLeft, Code2, Zap, Clock, AlertCircle,
    Activity, BarChart3, Terminal, Play, Save,
    Settings, Copy, Check, ChevronRight, Info,
    Globe, Shield, HardDrive, Cpu, ExternalLink, XCircle, Trash2,
    Search, List, Filter, Download, History
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import Editor from '@monaco-editor/react'
import {
    LineChart, Line, AreaChart, Area, XAxis, YAxis,
    CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts'
import { format } from 'date-fns'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export interface EdgeFunction {
    id: string
    _id?: string
    name: string
    label: string
    description?: string
    endpoint_url: string
    timeout_ms: number
    memory_mb?: number
    language?: string
    environment?: string
    is_active?: boolean
    total_invocations: number
    total_errors: number
    avg_execution_time_ms?: number
    last_executed_at?: string
    created_at: string
}

export interface InvocationLog {
    id: string
    _id?: string
    request_id?: string
    function_id: string
    project_id: string
    trigger_type?: string
    status: 'success' | 'error' | 'pending' | 'timeout'
    execution_time_ms: number
    request: any
    response?: any
    result?: any
    logs: any[]
    error?: string
    error_message?: string
    error_stack?: string
    created_at: string
}

export default function EdgeFunctionDetailsPage() {
    const params = useParams()
    const router = useRouter()
    const { activeProject } = useProject()

    const functionId = params.id as string
    const projectId = activeProject?.id

    const [func, setFunc] = useState<EdgeFunction | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'editor' | 'test' | 'metrics' | 'settings' | 'logs'>('editor')

    // Editor state
    const [code, setCode] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [hasChanges, setHasChanges] = useState(false)

    // Test state
    const [testPayload, setTestPayload] = useState('{\n  "name": "CloudSpak User"\n}')
    const [testResult, setTestResult] = useState<any>(null)
    const [isTesting, setIsTesting] = useState(false)
    const [testLogs, setTestLogs] = useState<any[]>([])

    // Metrics state
    const [metrics, setMetrics] = useState<any>(null)
    const [metricsLoading, setMetricsLoading] = useState(false)

    // Logs state
    const [historicalLogs, setHistoricalLogs] = useState<InvocationLog[]>([])
    const [logsLoading, setLogsLoading] = useState(false)
    const [selectedLog, setSelectedLog] = useState<InvocationLog | null>(null)

    // Misc
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        if (projectId && functionId) {
            loadData()
        }
    }, [projectId, functionId])

    useEffect(() => {
        if (activeTab === 'logs' && projectId && functionId) {
            loadLogs()
        }
        if (activeTab === 'metrics' && projectId && functionId) {
            loadMetrics()
        }
    }, [activeTab, projectId, functionId])

    const loadData = async () => {
        try {
            setLoading(true)
            const [funcRes, codeRes] = await Promise.all([
                apiSvc.getFunction(projectId!, functionId),
                apiSvc.getFunctionCode(projectId!, functionId).catch(() => null)
            ])

            const functionData = funcRes.data.function || funcRes.data
            setFunc(functionData)

            const initialCode = codeRes?.data?.code || functionData.code || ''
            setCode(initialCode)
            setHasChanges(false)
        } catch (err: any) {
            setError(err.message || 'Failed to load function details')
        } finally {
            setLoading(false)
        }
    }

    const loadLogs = async () => {
        if (!projectId || !functionId) return
        try {
            setLogsLoading(true)
            const res = await apiSvc.getFunctionLogs(projectId, functionId)
            setHistoricalLogs(res.data.logs || [])
        } catch (err) {
            console.error("Failed to load logs", err)
        } finally {
            setLogsLoading(false)
        }
    }

    const fetchLogDetail = async (requestId: string) => {
        if (!projectId) return
        try {
            const res = await apiSvc.getInvocationLog(projectId, requestId)
            setSelectedLog(res.data.log)
        } catch (err) {
            console.error("Failed to fetch log details", err)
        }
    }

    const loadMetrics = async () => {
        if (!projectId || !functionId) return
        try {
            setMetricsLoading(true)
            const res = await apiSvc.getFunctionMetrics(projectId, functionId)
            setMetrics(res.data.metrics)
        } catch (err) {
            console.error("Failed to load metrics", err)
        } finally {
            setMetricsLoading(false)
        }
    }

    const handleSave = async () => {
        if (!projectId || !functionId) return
        try {
            setIsSaving(true)
            await apiSvc.updateFunction(projectId, functionId, { code })
            setHasChanges(false)
        } catch (err) {
            console.error("Save failed", err)
        } finally {
            setIsSaving(false)
        }
    }

    const handleTest = async () => {
        if (!projectId || !functionId) return
        try {
            setIsTesting(true)
            setTestResult(null)
            setTestLogs([])

            let payload = {}
            try {
                payload = JSON.parse(testPayload)
            } catch (e) {
                // handle invalid json
            }

            const res = await apiSvc.testFunction(projectId, functionId, payload)
            setTestResult(res.data)
            if (res.data.logs) {
                setTestLogs(res.data.logs)
            }
        } catch (err: any) {
            setTestResult({
                status: 'error',
                error: err.response?.data?.error || err.message,
                error_stack: err.response?.data?.error_stack
            })
        } finally {
            setIsTesting(false)
        }
    }

    const copyEndpoint = () => {
        if (!func) return
        navigator.clipboard.writeText(func.endpoint_url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    if (!func || error) {
        return (
            <div className="p-4">
                <div className="max-w-xl mx-auto text-center space-y-4 mt-20">
                    <XCircle className="w-12 h-12 text-red-500 mx-auto opacity-50" />
                    <h2 className="text-xl font-bold text-white">Function Not Found</h2>
                    <p className="text-white/40">{error || "We couldn't find the function you're looking for."}</p>
                    <button onClick={() => router.push('/edge-functions')} className="bg-white/5 border border-white/10 px-4 py-2 rounded-lg text-white hover:bg-white/10 transition-all">
                        Back to Functions
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col bg-[#020202]">
            {/* Nav Header */}
            <div className="px-4 py-3 border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-30">
                <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push('/edge-functions')}
                            className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/20 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2 mb-0.5">
                                <h1 className="text-sm font-bold text-white uppercase tracking-tight leading-none">{func.label}</h1>
                                <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest">
                                    {func.language}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-mono">
                                <span className="text-white/20 truncate max-w-[150px]">{func.name}</span>
                                <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded text-blue-400/60 transition-colors hover:text-blue-400">
                                    <Globe className="w-2.5 h-2.5" />
                                    <span className="truncate max-w-[200px]">{func.endpoint_url}</span>
                                    <button onClick={copyEndpoint} className="hover:text-white transition-colors">
                                        {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {hasChanges && (
                            <span className="text-[9px] text-yellow-500 font-bold uppercase tracking-widest bg-yellow-500/5 px-2 py-1 rounded border border-yellow-500/10 mr-1 animate-pulse">
                                Unsaved Changes
                            </span>
                        )}
                        <button
                            onClick={handleSave}
                            disabled={isSaving || !hasChanges}
                            className={cn(
                                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-tight transition-all active:scale-95",
                                hasChanges
                                    ? "bg-blue-500 text-white shadow-lg shadow-blue-500/10"
                                    : "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
                            )}
                        >
                            <Save className="w-3.5 h-3.5" /> {isSaving ? "Saving..." : "Save"}
                        </button>
                        <button
                            onClick={handleTest}
                            disabled={isTesting}
                            className="flex items-center gap-1.5 bg-white text-black px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-tight hover:bg-neutral-200 transition-all active:scale-95"
                        >
                            <Play className="w-3.5 h-3.5 fill-current" /> {isTesting ? "Running..." : "Test"}
                        </button>
                    </div>
                </div>

                {/* Tab Bar */}
                <div className="max-w-[1600px] mx-auto mt-3 flex flex-wrap items-center gap-1">
                    {[
                        { id: 'editor', label: 'Source', icon: Code2 },
                        { id: 'test', label: 'Console', icon: Play },
                        { id: 'metrics', label: 'Metrics', icon: BarChart3 },
                        { id: 'logs', label: 'History', icon: History },
                        { id: 'settings', label: 'Settings', icon: Settings },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={cn(
                                "flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                                activeTab === tab.id
                                    ? "bg-white/10 text-white"
                                    : "text-white/30 hover:text-white/50 hover:bg-white/5"
                            )}
                        >
                            <tab.icon className="w-3 h-3" /> {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden relative">
                <AnimatePresence mode="wait">
                    {activeTab === 'editor' && (
                        <motion.div
                            key="editor"
                            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
                            className="h-full flex flex-col p-4"
                        >
                            <div className="flex-1 min-h-[500px] h-[calc(100vh-280px)] bg-neutral-900/50 border border-white/10 rounded-xl overflow-hidden flex flex-col relative group">
                                <Editor
                                    height="100%"
                                    language={func.language === 'typescript' ? 'typescript' : 'javascript'}
                                    theme="vs-dark"
                                    value={code}
                                    loading={<div className="h-full w-full flex items-center justify-center bg-black/20 text-white/20 font-mono text-xs">Initializing Monaco...</div>}
                                    onChange={(val) => {
                                        setCode(val || '')
                                        setHasChanges(true)
                                    }}
                                    options={{
                                        fontSize: 14,
                                        fontFamily: 'Space Mono',
                                        lineHeight: 24,
                                        minimap: { enabled: false },
                                        scrollBeyondLastLine: true,
                                        roundedSelection: true,
                                        padding: { top: 20, bottom: 200 },
                                        lineNumbers: 'on',
                                        renderLineHighlight: 'all',
                                        automaticLayout: true,
                                        scrollbar: {
                                            vertical: 'visible',
                                            horizontal: 'visible',
                                            useShadows: false,
                                            verticalScrollbarSize: 8,
                                            horizontalScrollbarSize: 8
                                        }
                                    }}
                                />
                                <div className="absolute top-4 right-4 flex items-center gap-4 z-20 pointer-events-none">
                                    <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-black/60 border border-white/10 backdrop-blur-md">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Live Runner</span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'test' && (
                        <motion.div
                            key="test"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="h-full grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 overflow-auto"
                        >
                            {/* Input Payload */}
                            <div className="space-y-2 flex flex-col h-full">
                                <div className="flex items-center justify-between px-2">
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Request Body (JSON)</h3>
                                </div>
                                <div className="flex-1 bg-neutral-900 border border-white/10 rounded-xl overflow-hidden relative">
                                    <Editor
                                        height="100%"
                                        defaultLanguage="json"
                                        theme="vs-dark"
                                        value={testPayload}
                                        onChange={(val) => setTestPayload(val || '')}
                                        options={{
                                            fontSize: 13,
                                            fontFamily: 'Space Mono',
                                            minimap: { enabled: false },
                                            padding: { top: 16 },
                                            lineNumbers: 'off'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Output Result */}
                            <div className="space-y-2 flex flex-col h-full">
                                <div className="flex items-center justify-between px-2">
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Response & Logs</h3>
                                    {testResult && (
                                        <div className={cn(
                                            "text-[10px] font-bold uppercase px-2 py-1 rounded-md",
                                            testResult.status === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                        )}>
                                            {testResult.status} {testResult.execution_time_ms ? `(${testResult.execution_time_ms}ms)` : ''}
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 space-y-2 flex flex-col">
                                    {/* Result JSON */}
                                    <div className="flex-1 bg-black border border-white/10 rounded-xl p-4 font-mono overflow-auto relative group">
                                        {!testResult ? (
                                            <div className="h-full flex flex-col items-center justify-center text-center space-y-2 opacity-30">
                                                <Play className="w-8 h-8" />
                                                <p className="text-xs">Click 'Test Now' to execute the function</p>
                                            </div>
                                        ) : (
                                            <pre className="text-xs text-blue-400">
                                                {JSON.stringify(testResult.result || testResult.error || testResult, null, 2)}
                                            </pre>
                                        )}
                                    </div>

                                    {/* Execution Logs */}
                                    <div className="flex-1 bg-[#050505] border border-white/10 rounded-xl p-4 font-mono overflow-hidden flex flex-col">
                                        <div className="flex items-center gap-2 mb-2 text-white/30 text-[10px] font-bold uppercase tracking-widest">
                                            <Terminal className="w-3 h-3" /> Console Output
                                        </div>
                                        <div className="flex-1 overflow-auto space-y-2 text-xs custom-scrollbar">
                                            {testLogs.length > 0 ? (
                                                testLogs.map((log, i) => (
                                                    <div key={i} className="flex gap-3 group">
                                                        <span className="text-white/10 whitespace-nowrap shrink-0 group-hover:text-white/30 transition-colors">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                                                        <span className={cn(
                                                            "break-all",
                                                            log.level === 'error' ? 'text-red-400' :
                                                                log.level === 'warn' ? 'text-yellow-400' : 'text-white/60'
                                                        )}>
                                                            {typeof log.message === 'string' ? log.message : JSON.stringify(log.message, null, 2)}
                                                        </span>
                                                    </div>
                                                ))
                                            ) : testResult ? (
                                                <p className="text-white/20 italic">No console logs recorded.</p>
                                            ) : (
                                                <p className="text-white/10 italic">Logs will appear here...</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'metrics' && (
                        <motion.div
                            key="metrics"
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="h-full p-4 overflow-auto custom-scrollbar"
                        >
                            <div className="max-w-[1400px] mx-auto space-y-6 pb-10">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all cursor-default">
                                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-2">Total Invocations</p>
                                        <h3 className="text-3xl font-bold text-white tracking-tight">{(metrics?.total_invocations || func.total_invocations).toLocaleString()}</h3>
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all cursor-default">
                                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-2">Success Rate</p>
                                        <h3 className="text-3xl font-bold text-green-400 tracking-tight">
                                            {metrics?.success_rate || (func.total_invocations > 0 ? ((1 - func.total_errors / func.total_invocations) * 100).toFixed(1) : '100.0')}%
                                        </h3>
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all cursor-default">
                                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-2">Avg Latency</p>
                                        <h3 className="text-3xl font-bold text-blue-400 tracking-tight">
                                            {metrics?.avg_execution_time_ms || func.avg_execution_time_ms || '--'}
                                            <span className="text-base ml-1 text-white/20 font-medium">ms</span>
                                        </h3>
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all cursor-default">
                                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-2">P95 Latency</p>
                                        <h3 className="text-3xl font-bold text-purple-400 tracking-tight">
                                            {metrics?.p95_execution_time_ms || '--'}
                                            <span className="text-base ml-1 text-white/20 font-medium">ms</span>
                                        </h3>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 h-[300px] flex flex-col relative overflow-hidden group">
                                        <div className="relative z-10 flex flex-col h-full">
                                            <h4 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                                <BarChart3 className="w-4 h-4 text-blue-400" /> Latency Over Time
                                            </h4>
                                            <div className="flex-1 w-full min-h-0">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <AreaChart data={metrics?.recent_invocations?.slice().reverse() || []}>
                                                        <defs>
                                                            <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                                            </linearGradient>
                                                        </defs>
                                                        <XAxis
                                                            dataKey="created_at"
                                                            hide
                                                        />
                                                        <YAxis
                                                            stroke="#ffffff20"
                                                            fontSize={10}
                                                            tickFormatter={(val) => `${val}ms`}
                                                        />
                                                        <Tooltip
                                                            contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                                                            itemStyle={{ color: '#3b82f6' }}
                                                            labelFormatter={(label) => format(new Date(label), 'MMM dd HH:mm:ss')}
                                                        />
                                                        <Area
                                                            type="monotone"
                                                            dataKey="execution_time_ms"
                                                            stroke="#3b82f6"
                                                            fillOpacity={1}
                                                            fill="url(#colorLatency)"
                                                            strokeWidth={2}
                                                        />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 h-[300px] flex flex-col relative overflow-hidden group">
                                        <div className="relative z-10 flex flex-col h-full">
                                            <h4 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                                <Activity className="w-4 h-4 text-green-400" /> Health & Load
                                            </h4>
                                            <div className="flex-1 w-full min-h-0">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={[
                                                        { name: 'Success', count: metrics?.success_count || 0, color: '#22c55e' },
                                                        { name: 'Errors', count: metrics?.error_count || 0, color: '#ef4444' },
                                                        { name: 'Timeouts', count: metrics?.timeout_count || 0, color: '#f59e0b' }
                                                    ]}>
                                                        <XAxis dataKey="name" stroke="#ffffff20" fontSize={10} />
                                                        <YAxis stroke="#ffffff20" fontSize={10} />
                                                        <Tooltip
                                                            contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                                                            cursor={{ fill: '#ffffff05' }}
                                                        />
                                                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                                            {
                                                                [
                                                                    { color: '#22c55e' },
                                                                    { color: '#ef4444' },
                                                                    { color: '#f59e0b' }
                                                                ].map((entry, index) => (
                                                                    <rect key={`cell-${index}`} fill={entry.color} />
                                                                ))
                                                            }
                                                        </Bar>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {[
                                        { label: 'P50 Latency', value: metrics?.p50_execution_time_ms || 0, color: 'bg-blue-500' },
                                        { label: 'P95 Latency', value: metrics?.p95_execution_time_ms || 0, color: 'bg-indigo-500' },
                                        { label: 'P99 Latency', value: metrics?.p99_execution_time_ms || 0, color: 'bg-purple-500' },
                                        { label: 'Max Latency', value: metrics?.max_execution_time_ms || 0, color: 'bg-pink-500' },
                                    ].map((p, i) => (
                                        <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-4">
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">{p.label}</p>
                                            <div className="flex items-center justify-between">
                                                <span className="text-xl font-bold text-white">{p.value}ms</span>
                                                <div className={cn("w-2 h-6 rounded-full", p.color)} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {
                        activeTab === 'logs' && (
                            <motion.div
                                key="logs"
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                className="h-full p-4 flex flex-col"
                            >
                                <div className="flex-1 bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col">
                                    <div className="px-4 py-4 border-b border-white/5 flex items-center justify-between bg-black/20">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-lg font-bold text-white">Invocation History</h3>
                                            <span className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold rounded-md uppercase">Realtime</span>
                                        </div>
                                        <button onClick={loadLogs} className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-4 py-2 text-white text-sm font-bold transition-all active:scale-95 flex items-center gap-2">
                                            <History className="w-4 h-4" /> Refresh Logs
                                        </button>
                                    </div>

                                    {logsLoading ? (
                                        <div className="p-4 space-y-4">
                                            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-16 rounded-lg bg-white/5 animate-pulse" />)}
                                        </div>
                                    ) : historicalLogs.length > 0 ? (
                                        <table className="w-full text-left border-collapse">
                                            <thead className="sticky top-0 bg-[#0a0a0a] z-10">
                                                <tr className="text-[10px] font-bold uppercase tracking-widest text-white/20 border-b border-white/5">
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3">Time (UTC)</th>
                                                    <th className="px-4 py-3">Latency</th>
                                                    <th className="px-4 py-3">Trigger</th>
                                                    <th className="px-4 py-3 text-right">Execution ID</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5 font-mono">
                                                {historicalLogs.map((log) => (
                                                    <tr key={log.id || (log as any)._id} className="hover:bg-white/5 transition-colors group cursor-pointer" onClick={() => fetchLogDetail(log.request_id || log.id || (log as any)._id)}>
                                                        <td className="px-4 py-4">
                                                            <span className={cn(
                                                                "px-2 py-1 rounded-md text-[10px] font-bold uppercase",
                                                                log.status === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                                            )}>
                                                                {log.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-4 text-xs text-white/60">
                                                            {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <Clock className="w-3 h-3 text-white/20" />
                                                                <span className="text-white font-bold">{log.execution_time_ms}ms</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <span className="text-white/40 text-[10px] font-bold px-2 py-0.5 border border-white/10 rounded uppercase">{(log as any).trigger_type || 'HTTP'}</span>
                                                        </td>
                                                        <td className="px-4 py-4 text-[11px] text-white/20 text-right group-hover:text-white/50 transition-colors">
                                                            {log.request_id || log.id || (log as any)._id}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                                            <div className="w-16 h-16 rounded-xl bg-white/5 flex items-center justify-center text-white/10 mb-2">
                                                <History className="w-8 h-8" />
                                            </div>
                                            <h4 className="text-lg font-bold text-white">No historical records</h4>
                                            <p className="text-white/30 max-w-sm">No invocation logs found for this function yet. Try running a test execution.</p>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}

                    {
                        activeTab === 'settings' && (
                            <motion.div
                                key="settings"
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                className="h-full p-4 overflow-auto custom-scrollbar pb-16"
                            >
                                <div className="max-w-4xl space-y-6">
                                    <section className="space-y-4">
                                        <h3 className="text-xl font-bold text-white flex items-center gap-3">
                                            <div className="p-2 bg-blue-500/10 rounded-lg">
                                                <Zap className="w-5 h-5 text-blue-500" />
                                            </div>
                                            General Configuration
                                        </h3>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold uppercase tracking-widest text-white/40">Display Label</label>
                                                <div className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white text-lg font-bold">
                                                    {func.label}
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold uppercase tracking-widest text-white/40">Internal Name</label>
                                                <div className="w-full bg-black border border-white/10 rounded-lg py-3 px-4 text-white/40 font-mono">
                                                    {func.name}
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    <section className="space-y-4">
                                        <h3 className="text-xl font-bold text-white flex items-center gap-3">
                                            <div className="p-2 bg-purple-500/10 rounded-lg">
                                                <Shield className="w-5 h-5 text-purple-500" />
                                            </div>
                                            Infrastructure & Limits
                                        </h3>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4 group hover:bg-white/10 transition-all">
                                                <div className="flex items-center gap-2 text-white/30 group-hover:text-white/60 transition-colors">
                                                    <HardDrive className="w-4 h-4" /> <span className="text-[10px] font-bold uppercase tracking-widest">Memory</span>
                                                </div>
                                                <p className="text-2xl font-bold">{func.memory_mb || 128} <span className="text-base text-white/20">MB</span></p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4 group hover:bg-white/10 transition-all">
                                                <div className="flex items-center gap-2 text-white/30 group-hover:text-white/60 transition-colors">
                                                    <Clock className="w-4 h-4" /> <span className="text-[10px] font-bold uppercase tracking-widest">Timeout</span>
                                                </div>
                                                <p className="text-2xl font-bold">{func.timeout_ms} <span className="text-base text-white/20">ms</span></p>
                                            </div>
                                            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4 group hover:bg-white/10 transition-all">
                                                <div className="flex items-center gap-2 text-white/30 group-hover:text-white/60 transition-colors">
                                                    <Cpu className="w-4 h-4" /> <span className="text-[10px] font-bold uppercase tracking-widest">Runtime</span>
                                                </div>
                                                <p className="text-2xl font-bold capitalize">{func.language || 'Node.js'}</p>
                                            </div>
                                        </div>
                                    </section>

                                    <div className="pt-6">
                                        <button
                                            onClick={async () => {
                                                if (confirm(`Are you sure you want to delete ${func.name}? This cannot be undone.`)) {
                                                    await apiSvc.deleteFunction(projectId!, functionId);
                                                    router.push('/edge-functions');
                                                }
                                            }}
                                            className="flex items-center gap-2 text-red-500 font-bold hover:bg-red-500/10 px-4 py-2 rounded-lg transition-all border border-red-500/20 active:scale-95"
                                        >
                                            <Trash2 className="w-4 h-4" /> Dangerous: Remove Function Permanently
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                </AnimatePresence>
            </div>

            {/* Log Detail Sidebar */}
            <AnimatePresence>
                {selectedLog && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedLog(null)}
                            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm shadow-2xl"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-black border-l border-white/10 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] flex flex-col"
                        >
                            <div className="flex items-center justify-between p-6 border-b border-white/5 bg-neutral-950/50 backdrop-blur-md sticky top-0 z-10">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <span className={cn(
                                            "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest",
                                            selectedLog.status === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                        )}>
                                            {selectedLog.status}
                                        </span>
                                        <h2 className="text-lg font-bold text-white tracking-tight">Execution Details</h2>
                                    </div>
                                    <p className="text-white/20 text-[10px] font-mono">{selectedLog.request_id || selectedLog.id}</p>
                                </div>
                                <button
                                    onClick={() => setSelectedLog(null)}
                                    className="w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-full transition-all active:scale-90 group"
                                >
                                    <ChevronRight className="w-5 h-5 text-white/40 group-hover:text-white" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                                {/* Core Info */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-1">Latency</p>
                                        <p className="text-xl font-bold text-white">{selectedLog.execution_time_ms}ms</p>
                                    </div>
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-1">Trigger</p>
                                        <p className="text-xl font-bold text-white capitalize">{selectedLog.trigger_type || 'HTTP'}</p>
                                    </div>
                                </div>

                                {/* Request Data */}
                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
                                        <Download className="w-3 h-3" /> Request Data
                                    </h4>
                                    <div className="bg-[#050505] border border-white/5 rounded-xl p-4 font-mono text-xs overflow-auto max-h-[300px]">
                                        <pre className="text-blue-400/80 leading-relaxed">
                                            {selectedLog.request ? JSON.stringify(selectedLog.request, null, 2) : '// No request data recorded'}
                                        </pre>
                                    </div>
                                </div>

                                {/* Response Body */}
                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
                                        <ExternalLink className="w-3 h-3" /> Response Body
                                    </h4>
                                    <div className="bg-[#050505] border border-white/5 rounded-xl p-4 font-mono text-xs overflow-auto max-h-[300px]">
                                        <pre className="text-green-400/80 leading-relaxed">
                                            {selectedLog.result || selectedLog.response ? JSON.stringify(selectedLog.result || selectedLog.response, null, 2) : '// No response data recorded'}
                                        </pre>
                                    </div>
                                </div>

                                {/* Console Logs */}
                                <div className="space-y-3">
                                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
                                        <Terminal className="w-3 h-3" /> Runtime Output
                                    </h4>
                                    <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 font-mono text-xs space-y-3 min-h-[100px]">
                                        {selectedLog.logs && selectedLog.logs.length > 0 ? (
                                            selectedLog.logs.map((log: any, i: number) => (
                                                <div key={i} className="flex gap-4 border-b border-white/5 pb-2 last:border-0 last:pb-0 group">
                                                    <span className="text-white/10 w-24 shrink-0 font-mono">
                                                        [{new Date(log.timestamp).toLocaleTimeString()}]
                                                    </span>
                                                    <span className={cn(
                                                        "break-all leading-relaxed",
                                                        log.level === 'error' ? 'text-red-400' :
                                                            log.level === 'warn' ? 'text-yellow-400' : 'text-white/60'
                                                    )}>
                                                        {typeof log.message === 'string' ? log.message : JSON.stringify(log.message, null, 2)}
                                                    </span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="h-20 flex items-center justify-center opacity-20 italic">
                                                No console output was emitted.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.1);
                }
                .monaco-editor, .monaco-editor-background, .monaco-editor .margin {
                    background-color: transparent !important;
                }
            `}</style>
        </div >
    )
}