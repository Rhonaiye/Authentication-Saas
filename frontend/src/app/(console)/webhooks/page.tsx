'use client'

import React, { useState, useEffect } from 'react'
import {
    Webhook,
    Plus,
    ArrowRight,
    ExternalLink,
    ShieldCheck,
    Activity,
    Settings2,
    Trash2,
    Globe,
    Loader2,
    CheckCircle2,
    XCircle,
    Copy,
    Check,
    ChevronDown
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

function WebhookCard({ hook, index, projectId, onDelete }: { hook: any; index: number; projectId: string; onDelete: () => void }) {
    const [expanded, setExpanded] = useState(false)
    const [deliveries, setDeliveries] = useState<any[]>([])
    const [loadingLogs, setLoadingLogs] = useState(false)

    const toggleExpand = async () => {
        if (!expanded && deliveries.length === 0) {
            setLoadingLogs(true)
            try {
                const res = await apiSvc.getWebhookDeliveries(projectId, hook._id, { limit: 10 })
                setDeliveries(res.data.data || [])
            } catch { }
            setLoadingLogs(false)
        }
        setExpanded(!expanded)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="v-card group overflow-hidden"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1 flex items-start gap-4">
                    <div className="w-10 h-10 mt-1 rounded-lg bg-[#050505] border border-[#1f1f1f] flex items-center justify-center shrink-0">
                        <Webhook className="w-5 h-5 text-[#444] group-hover:text-white transition-colors" />
                    </div>
                    <div>
                        <div className="flex items-center gap-3">
                            <h3 className="text-[14px] font-bold text-white tracking-tight">{hook.name}</h3>
                            <span className={cn(
                                "w-1.5 h-1.5 rounded-full shadow-[0_0_5px_currentColor]",
                                hook.is_active ? "bg-green-500 text-green-500" : "bg-[#444] text-[#444]"
                            )} />
                        </div>
                        <p className="text-[11px] text-[#666] font-mono mt-1 break-all">{hook.url}</p>
                        <div className="flex flex-wrap gap-2 mt-3">
                            <div className="text-[9px] font-bold text-[#444] uppercase tracking-widest border border-[#1f1f1f] px-1.5 py-0.5 rounded">
                                Resource: <span className="text-white ml-1">{hook.resource}</span>
                            </div>
                            {hook.events?.map((e: string) => (
                                <span key={e} className="px-1.5 py-0.5 rounded bg-blue-500/10 text-[9px] font-bold text-blue-400 uppercase tracking-widest border border-blue-500/20">
                                    {e}
                                </span>
                            ))}
                            {hook.retry?.enabled && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-[9px] font-bold text-purple-400 uppercase tracking-widest border border-purple-500/20">
                                    Retry: {hook.retry.maxAttempts || 5}x
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                    {/* Delivery stats */}
                    <div className="hidden sm:flex gap-6 text-center">
                        <div>
                            <p className="text-[9px] text-[#444] font-bold uppercase tracking-widest mb-0.5">Delivered</p>
                            <p className="font-bold text-sm text-white">{hook.total_deliveries || 0}</p>
                        </div>
                        <div>
                            <p className="text-[9px] text-[#444] font-bold uppercase tracking-widest mb-0.5">Failed</p>
                            <p className={cn("font-bold text-sm", (hook.total_failures || 0) > 0 ? "text-red-400" : "text-white")}>{hook.total_failures || 0}</p>
                        </div>
                    </div>
                    <div className="h-8 w-px bg-[#1f1f1f] hidden sm:block" />
                    <div className="flex gap-2">
                        <button
                            onClick={toggleExpand}
                            className="p-2 border border-[#1f1f1f] hover:bg-[#111] rounded transition-all"
                            title="View Delivery Logs"
                        >
                            <ChevronDown className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")} />
                        </button>
                        <button
                            onClick={onDelete}
                            className="p-2 border border-[#1f1f1f] hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 rounded transition-all"
                            title="Delete Webhook"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Expandable Delivery Logs */}
            <AnimatePresence>
                {expanded && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="mt-6 pt-4 border-t border-[#1f1f1f]">
                            <h4 className="text-[10px] font-bold text-[#444] uppercase tracking-widest mb-3">Recent Deliveries</h4>
                            {loadingLogs ? (
                                <div className="py-6 text-center text-[#444] text-xs animate-pulse">Loading logs...</div>
                            ) : deliveries.length === 0 ? (
                                <div className="py-6 text-center text-[#444] text-xs">No delivery logs yet.</div>
                            ) : (
                                <div className="space-y-2">
                                    {deliveries.map((log: any) => (
                                        <div key={log._id} className="flex items-center justify-between p-3 bg-[#050505] border border-[#1f1f1f] rounded-lg text-xs">
                                            <div className="flex items-center gap-3">
                                                <span className={cn(
                                                    "w-2 h-2 rounded-full",
                                                    log.status === 'success' ? "bg-green-500" :
                                                        log.status === 'failed' ? "bg-red-500" :
                                                            log.status === 'retrying' ? "bg-yellow-500 animate-pulse" :
                                                                "bg-[#444]"
                                                )} />
                                                <span className="font-mono text-[#888]">{log.event}</span>
                                                <span className="text-[#444]">→</span>
                                                <span className="font-mono text-[#666]">{log.resource || 'n/a'}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                {log.latency_ms && (
                                                    <span className="text-[#444] font-mono">{log.latency_ms}ms</span>
                                                )}
                                                <span className="text-[#444]">Attempt {log.attempt}/{log.max_attempts}</span>
                                                {log.response_status && (
                                                    <span className={cn(
                                                        "font-mono font-bold",
                                                        log.response_status >= 200 && log.response_status < 300 ? "text-green-400" : "text-red-400"
                                                    )}>
                                                        {log.response_status}
                                                    </span>
                                                )}
                                                <span className="text-[#333]">{new Date(log.createdAt).toLocaleTimeString()}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}


export default function WebhooksPage() {
    const { activeProject } = useProject()
    const [webhooks, setWebhooks] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [showCreate, setShowCreate] = useState(false)
    const [creating, setCreating] = useState(false)
    const [copiedSecret, setCopiedSecret] = useState<string | null>(null)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [deletingHookId, setDeletingHookId] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        url: '',
        events: ['all'],
        resource: 'all'
    })

    const [newSecret, setNewSecret] = useState<string | null>(null)

    useEffect(() => {
        if (activeProject) {
            fetchWebhooks()
        }
    }, [activeProject])

    const fetchWebhooks = async () => {
        if (!activeProject) return
        try {
            setLoading(true)
            const res = await apiSvc.listWebhooks(activeProject.id)
            setWebhooks(res.data.webhooks || [])
        } catch (error) {
            console.error('Failed to fetch webhooks:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeProject) return
        setCreating(true)
        setMsg({ type: '', text: '' })
        setNewSecret(null)
        try {
            const res = await apiSvc.createWebhook(activeProject.id, formData)
            setMsg({ type: 'success', text: 'Webhook created successfully' })
            setNewSecret(res.data.secret) // Show the secret once
            setShowCreate(false)
            setFormData({ name: '', url: '', events: ['all'], resource: 'all' })
            fetchWebhooks()
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to create webhook' })
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = (webhookId: string) => {
        setDeletingHookId(webhookId)
        setShowDeleteConfirm(true)
    }

    const performDelete = async () => {
        if (!activeProject || !deletingHookId) return
        try {
            setIsDeleting(true)
            await apiSvc.deleteWebhook(activeProject.id, deletingHookId)
            setMsg({ type: 'success', text: 'Webhook deleted' })
            setShowDeleteConfirm(false)
            fetchWebhooks()
        } catch (err: any) {
            setMsg({ type: 'error', text: 'Failed to delete webhook' })
        } finally {
            setIsDeleting(false)
            setDeletingHookId(null)
        }
    }

    const copySecret = (secret: string) => {
        navigator.clipboard.writeText(secret)
        setCopiedSecret(secret)
        setTimeout(() => setCopiedSecret(null), 2000)
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <Globe className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">No Active Project</h2>
                <p className="text-[#666] max-w-sm mx-auto mb-8 text-sm">Please select a project to configure event webhooks.</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20 px-4 sm:px-0">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Webhooks</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Push real-time events to your external services for <span className="text-white font-medium">{activeProject.name}</span>.
                    </p>
                </div>
                <button
                    onClick={() => setShowCreate(!showCreate)}
                    className="button-primary px-6 py-2 flex items-center gap-2 max-w-fit"
                >
                    <Plus className="w-4 h-4" />
                    {showCreate ? 'Cancel' : 'Add Webhook'}
                </button>
            </header>

            {msg.text && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                        "p-4 rounded-md text-sm font-medium border flex items-center justify-between",
                        msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500"
                    )}
                >
                    <div className="flex items-center gap-3">
                        {msg.type === 'error' ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        {msg.text}
                    </div>
                </motion.div>
            )}

            {newSecret && (
                <div className="p-6 border border-blue-500/20 bg-blue-500/5 rounded-lg flex flex-col md:flex-row items-center justify-between gap-4">
                    <div>
                        <h4 className="text-sm font-bold text-blue-400">Webhook Secret</h4>
                        <p className="text-xs text-blue-500/80 mt-1">Please copy this secret now. It won't be displayed again.</p>
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <code className="text-[11px] bg-[#000] px-4 py-2 border border-[#1f1f1f] rounded font-mono text-[#aaa] truncate max-w-[200px] sm:max-w-[300px]">
                            {newSecret}
                        </code>
                        <button
                            onClick={() => copySecret(newSecret)}
                            className="p-2 border border-[#333] hover:bg-[#111] rounded text-[#888] transition-colors"
                        >
                            {copiedSecret === newSecret ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
            )}

            <AnimatePresence>
                {showCreate && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <form onSubmit={handleCreate} className="v-card space-y-4 mb-6">
                            <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                                <Plus className="w-4 h-4" />
                                Create Webhook
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="v-input"
                                        placeholder="e.g. Production Billing Sync"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Endpoint URL</label>
                                    <input
                                        type="url"
                                        required
                                        value={formData.url}
                                        onChange={e => setFormData({ ...formData, url: e.target.value })}
                                        className="v-input"
                                        placeholder="https://api.example.com/webhook"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Target Resource</label>
                                    <select
                                        value={formData.resource}
                                        onChange={e => setFormData({ ...formData, resource: e.target.value })}
                                        className="v-input bg-[#0a0a0a]"
                                    >
                                        <option value="all">All Resources</option>
                                        <option value="project">Project Updates</option>
                                        <option value="user">User Operations</option>
                                        <option value="file">File Uploads</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Event Types</label>
                                    <div className="flex flex-wrap gap-2 p-3 bg-[#050505] border border-[#1f1f1f] rounded-lg">
                                        {[
                                            'all', 'create', 'update', 'delete',
                                            'user.created', 'user.updated', 'user.deleted',
                                            'auth.login', 'auth.signup', 'auth.failed',
                                            'auth.2fa_enabled', 'auth.2fa_disabled', 'auth.password_reset',
                                            'auth.session.revoked'
                                        ].map(evt => (
                                            <label key={evt} className="flex items-center gap-1.5 cursor-pointer text-xs font-medium px-2 py-1">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.events.includes(evt)}
                                                    onChange={e => {
                                                        const isChecked = e.target.checked
                                                        if (evt === 'all') {
                                                            setFormData({ ...formData, events: isChecked ? ['all'] : [] })
                                                        } else {
                                                            const newEvts = isChecked
                                                                ? [...formData.events.filter(x => x !== 'all'), evt]
                                                                : formData.events.filter(x => x !== evt)
                                                            setFormData({ ...formData, events: newEvts.length === 0 ? ['all'] : newEvts })
                                                        }
                                                    }}
                                                    className="rounded border-[#333] bg-black text-blue-500 focus:ring-0"
                                                />
                                                <span className={cn(
                                                    "capitalize",
                                                    evt.includes('.') ? "text-blue-400/70" : "text-[#888]"
                                                )}>{evt}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit"
                                    disabled={creating || formData.events.length === 0}
                                    className="button-primary px-6 py-2 flex items-center gap-2"
                                >
                                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Webhook'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 gap-4">
                {loading && webhooks.length === 0 ? (
                    <div className="py-20 text-center text-[#444] font-medium text-[12px] uppercase tracking-widest animate-pulse">
                        Loading configurations...
                    </div>
                ) : webhooks.length === 0 ? (
                    <div className="py-20 border border-dashed border-[#1f1f1f] rounded-lg text-center space-y-4">
                        <p className="text-[#666] text-sm">No webhooks are configured for this project.</p>
                        <button onClick={() => setShowCreate(true)} className="text-white text-sm underline font-medium">Create One Now</button>
                    </div>
                ) : (
                    webhooks.map((hook, i) => (
                        <WebhookCard
                            key={hook._id}
                            hook={hook}
                            index={i}
                            projectId={activeProject.id}
                            onDelete={() => handleDelete(hook._id)}
                        />
                    ))
                )}
            </div>

            {/* Testing & Integration Guide */}
            <div className="mt-12 space-y-6">
                <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-blue-500" />
                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#444]">Integration Guide</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Step 1 */}
                    <div className="v-card p-6 bg-[#050505]/50 border-[#1a1a1a]">
                        <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 font-bold text-xs mb-4">1</div>
                        <h4 className="text-[13px] font-bold text-white mb-2">Setup Test Endpoint</h4>
                        <p className="text-[11px] text-[#666] leading-relaxed mb-4">
                            Use a service like <a href="https://webhook.site" target="_blank" className="text-white hover:underline">Webhook.site</a> to get a unique URL. This allows you to inspect real-time payloads without writing any code.
                        </p>
                        <div className="text-[10px] text-[#444] font-mono bg-black p-2 rounded border border-[#111]">
                            https://webhook.site/your-id
                        </div>
                    </div>

                    {/* Step 2 */}
                    <div className="v-card p-6 bg-[#050505]/50 border-[#1a1a1a]">
                        <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-500 font-bold text-xs mb-4">2</div>
                        <h4 className="text-[13px] font-bold text-white mb-2">Trigger Events</h4>
                        <p className="text-[11px] text-[#666] leading-relaxed mb-4">
                            Perform an action in your app, like logging in or signing up. CloudSpak will instantly dispatch the event to your endpoint.
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-[9px] font-bold text-blue-400 border border-blue-500/20">AUTH.LOGIN</span>
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-[9px] font-bold text-blue-400 border border-blue-500/20">USER.CREATED</span>
                        </div>
                    </div>

                    {/* Step 3 */}
                    <div className="v-card p-6 bg-[#050505]/50 border-[#1a1a1a]">
                        <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 font-bold text-xs mb-4">3</div>
                        <h4 className="text-[13px] font-bold text-white mb-2">Verify Signature</h4>
                        <p className="text-[11px] text-[#666] leading-relaxed mb-4">
                            Secure your endpoint by validating the <code className="text-[#888]">X-SpakCloud-Signature</code>. It is a <code className="text-white">HMAC-SHA256</code> hash of the raw body.
                        </p>
                        <div className="p-2 bg-black rounded border border-[#111] font-mono text-[9px] text-green-500/70 overflow-hidden truncate">
                            sha256=9541c56...
                        </div>
                    </div>
                </div>

                <div className="v-card p-0 bg-[#050505] overflow-hidden">
                    <div className="p-4 border-b border-[#1f1f1f] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Settings2 className="w-4 h-4 text-[#444]" />
                            <h4 className="text-[11px] font-bold uppercase tracking-widest text-[#888]">Example Payload</h4>
                        </div>
                        <span className="text-[9px] font-mono text-[#333]">application/json</span>
                    </div>
                    <pre className="p-6 text-[11px] font-mono text-[#666] leading-relaxed overflow-x-auto bg-[#030303]">
                        {JSON.stringify({
                            event: "auth.login",
                            resource: "user",
                            data: {
                                userId: "6999a5e...",
                                email: "user@example.com",
                                role: "member",
                                action: "auth.login",
                                metadata: {}
                            },
                            timestamp: new Date().toISOString(),
                            delivery_id: "dl_98765..."
                        }, null, 2)}
                    </pre>
                </div>
            </div>

            <ConfirmationToast
                show={showDeleteConfirm}
                title="Delete Webhook"
                message="Are you sure you want to permanently delete this webhook? It will stop sending event notifications immediately."
                onConfirm={performDelete}
                onCancel={() => {
                    setShowDeleteConfirm(false)
                    setDeletingHookId(null)
                }}
                confirmText="Delete"
                isLoading={isDeleting}
            />
        </div>
    )
}
