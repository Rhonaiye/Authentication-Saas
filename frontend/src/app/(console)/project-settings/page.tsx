'use client'

import React, { useState, useEffect } from 'react'
import {
    Settings,
    Shield,
    Mail,
    Lock,
    Zap,
    Save,
    Trash2,
    RefreshCw,
    CheckCircle2,
    Info,
    ChevronRight,
    Smartphone,
    Bell,
    Globe,
    Copy,
    Check
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Dropdown } from '@/components/ui/Dropdown'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function ProjectSettingsPage() {
    const { activeProject, refreshProjects, setActiveProject } = useProject()
    const router = useRouter()
    const [activeTab, setActiveTab] = useState('general')
    const [saving, setSaving] = useState(false)
    const [rotating, setRotating] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [showConfirmKey, setShowConfirmKey] = useState(false)
    const [showConfirmDelete, setShowConfirmDelete] = useState(false)
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [copied, setCopied] = useState(false)

    const [settings, setSettings] = useState({
        name: '',
        description: '',
        database_mode: 'managed',
        external_uri: '',
        rate_limit_window_ms: 60000,
        rate_limit_max_req: 100,
        access_token_expiry: '24h',
        refresh_token_expiry: '30d',
        resend_api_key: '',
        enabled_triggers: ['New User Signup', 'Password Reset']
    })

    useEffect(() => {
        if (activeProject) {
            const p = activeProject as any
            setSettings({
                name: p.name || '',
                description: p.description || '',
                database_mode: p.database_mode || 'managed',
                external_uri: '', // Don't show existing URI for security
                rate_limit_window_ms: p.settings?.security?.rate_limit_window_ms || 60000,
                rate_limit_max_req: p.settings?.security?.rate_limit_max_req || 100,
                access_token_expiry: p.settings?.security?.accessTokenExpiry || '24h',
                refresh_token_expiry: p.settings?.security?.refreshTokenExpiry || '30d',
                resend_api_key: p.settings?.notifications?.resend_api_key || '',
                enabled_triggers: p.settings?.notifications?.enabled_triggers || ['New User Signup', 'Password Reset']
            })
        }
    }, [activeProject])

    if (!activeProject) {
        return (
            <div className="max-w-4xl mx-auto py-20 text-center">
                <div className="v-card border-dashed flex flex-col items-center gap-6 py-20">
                    <RiSettings4Line className="w-12 h-12 text-gray-800" />
                    <p className="text-gray-500 max-w-sm lowercase">select a project to configure environment settings.</p>
                    <Link href="/dashboard" className="button-secondary">back to dashboard</Link>
                </div>
            </div>
        )
    }

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const handleRotateKey = () => {
        setShowConfirmKey(true)
    }

    const performRotateKey = async () => {
        setShowConfirmKey(false)
        try {
            setRotating(true)
            await apiSvc.rotateProjectApiKey(activeProject.id)
            await refreshProjects()
            setMsg({ type: 'success', text: 'key rotated.' })
        } catch (error) {
            setMsg({ type: 'error', text: 'failed to rotate key.' })
        } finally {
            setRotating(false)
            setTimeout(() => setMsg({ type: '', text: '' }), 5000)
        }
    }

    const handleSave = async () => {
        setSaving(true)
        setMsg({ type: '', text: '' })
        try {
            const currentProject = activeProject as any
            const payload = {
                name: settings.name,
                description: settings.description,
                database_mode: settings.database_mode,
                external_uri: settings.external_uri || undefined,
                settings: {
                    ...currentProject.settings,
                    security: {
                        rate_limit_window_ms: Number(settings.rate_limit_window_ms),
                        rate_limit_max_req: Number(settings.rate_limit_max_req),
                        accessTokenExpiry: settings.access_token_expiry,
                        refreshTokenExpiry: settings.refresh_token_expiry
                    },
                    notifications: {
                        resend_api_key: settings.resend_api_key,
                        enabled_triggers: settings.enabled_triggers
                    }
                }
            }
            const res = await apiSvc.updateProjectSettings(activeProject.id, payload)
            setMsg({ type: 'success', text: 'settings saved.' })
            setActiveProject({ ...activeProject, ...res.data.project })
            await refreshProjects()
        } catch (error: any) {
            setMsg({ type: 'error', text: error.response?.data?.error || 'failed to save.' })
        } finally {
            setSaving(false)
            setTimeout(() => setMsg({ type: '', text: '' }), 5000)
        }
    }

    const performDeleteProject = async () => {
        setShowConfirmDelete(false)
        try {
            setDeleting(true)
            await apiSvc.deleteProject(activeProject.id)
            setActiveProject(null)
            await refreshProjects()
            router.push('/dashboard')
        } catch (error: any) {
            setDeleting(false)
            setMsg({ type: 'error', text: 'failed to delete.' })
        }
    }

    return (
        <div className="max-w-5xl mx-auto space-y-12 py-10 px-6">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-display font-bold tracking-tight text-white leading-none">Settings</h1>
                    <p className="text-gray-500 text-sm mt-3 lowercase">configure project identity, keys, and security parameters.</p>
                </div>
                <div className="flex items-center gap-3">
                    {msg.text && (
                        <div className={cn(
                            "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border",
                            msg.type === 'error' ? "bg-red-500/10 border-red-500/20 text-red-500" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                        )}>
                            {msg.text}
                        </div>
                    )}
                    <button onClick={handleSave} disabled={saving} className="button-primary flex items-center gap-2">
                        {saving ? <RiRefreshLine className="animate-spin" /> : <RiSaveLine />}
                        {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Navigation Sidebar */}
                <div className="lg:col-span-3 space-y-2">
                    {[
                        { id: 'general', name: 'General', icon: RiSettings4Line },
                        { id: 'database', name: 'Database', icon: RiDatabase2Line },
                        { id: 'security', name: 'Security', icon: RiShieldLine },
                        { id: 'emails', name: 'Emails', icon: RiMailLine },
                        { id: 'danger', name: 'Danger', icon: RiDeleteBinLine, color: 'text-red-500' },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                                activeTab === tab.id ? "bg-white/5 text-white border border-white/10" : "text-gray-500 hover:text-white"
                            )}
                        >
                            <tab.icon className={cn("w-4 h-4", tab.color)} />
                            {tab.name}
                        </button>
                    ))}
                </div>

                <div className="lg:col-span-9">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-8"
                        >
                            {activeTab === 'general' && (
                                <div className="space-y-8">
                                    <div className="v-card space-y-6">
                                        <h3 className="text-mono-label text-white capitalize">Project Identity</h3>
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-mono-label !text-[10px]">Display Name</label>
                                                <input
                                                    type="text"
                                                    value={settings.name}
                                                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                                                    className="v-input w-full"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-mono-label !text-[10px]">Reference ID</label>
                                                <input
                                                    type="text"
                                                    disabled
                                                    value={activeProject.id}
                                                    className="v-input w-full opacity-50 font-mono"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-mono-label !text-[10px]">Description</label>
                                            <textarea
                                                className="v-input w-full min-h-[100px]"
                                                value={settings.description}
                                                onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="v-card space-y-6">
                                        <h3 className="text-mono-label text-white capitalize">API Infrastructure</h3>
                                        <div className="space-y-4">
                                            <label className="text-mono-label !text-[10px]">Active API Key</label>
                                            <div className="flex gap-2">
                                                <div className="v-input flex-1 font-mono text-xs bg-black/40 flex items-center truncate">
                                                    {(activeProject as any).api_key}
                                                </div>
                                                <button
                                                    onClick={() => copyToClipboard((activeProject as any).api_key)}
                                                    className="p-3 border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                                                >
                                                    {copied ? <RiCheckLine className="text-emerald-500" /> : <RiFileCopyLine />}
                                                </button>
                                                <button
                                                    onClick={handleRotateKey}
                                                    disabled={rotating}
                                                    className="p-3 border border-white/10 rounded-lg hover:bg-white/5 transition-colors disabled:opacity-50"
                                                >
                                                    <RiRefreshLine className={rotating ? "animate-spin" : ""} />
                                                </button>
                                            </div>
                                            <p className="text-[10px] text-gray-600 lowercase">rotate keys if you suspect a leak. existing tokens will be revoked.</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'database' && (
                                <div className="space-y-8">
                                    <div className="v-card space-y-8">
                                        <h3 className="text-mono-label text-white capitalize">Storage Architecture</h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {[
                                                { id: 'managed', name: 'Managed', desc: 'isolated cloudspak instance.' },
                                                { id: 'external', name: 'External URI', desc: 'direct connection to your cluster.' },
                                            ].map((mode) => (
                                                <button
                                                    key={mode.id}
                                                    onClick={() => setSettings({ ...settings, database_mode: mode.id as any })}
                                                    className={cn(
                                                        "p-6 rounded-2xl border text-left transition-all",
                                                        settings.database_mode === mode.id
                                                            ? "border-white/20 bg-white/5 shadow-xl"
                                                            : "border-white/5 bg-black/20 hover:bg-white/[0.02]"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <div className={cn(
                                                            "p-2 rounded-lg",
                                                            settings.database_mode === mode.id ? "bg-white/10 text-white" : "bg-white/5 text-gray-600"
                                                        )}>
                                                            <RiDatabase2Line className="w-5 h-5" />
                                                        </div>
                                                        <span className="text-xs font-bold uppercase tracking-widest text-white">{mode.name}</span>
                                                    </div>
                                                    <span className="text-[10px] text-gray-500 lowercase leading-relaxed block mt-3">
                                                        {mode.desc}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>

                                        <AnimatePresence mode="wait">
                                            {settings.database_mode === 'external' ? (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    className="space-y-4 pt-6 border-t border-white/5"
                                                >
                                                    <div className="space-y-2">
                                                        <label className="text-mono-label !text-[10px]">Connection URI</label>
                                                        <input
                                                            type="password"
                                                            value={settings.external_uri}
                                                            onChange={(e) => setSettings({ ...settings, external_uri: e.target.value })}
                                                            placeholder="mongodb+srv://..."
                                                            className="v-input w-full font-mono text-emerald-500"
                                                        />
                                                        <p className="text-[10px] text-gray-600 lowercase">leave blank to keep current URI. updates are encrypted at rest.</p>
                                                    </div>
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="space-y-4 pt-6 border-t border-white/5"
                                                >
                                                    <div className="space-y-2">
                                                        <label className="text-mono-label !text-[10px]">Managed Database Name</label>
                                                        <div className="v-input w-full opacity-50 font-mono text-xs flex items-center truncate">
                                                            {(activeProject as any).database_name || 'auto-generated'}
                                                        </div>
                                                        <p className="text-[10px] text-gray-600 lowercase">this isolated instance is automatically managed and backed up by cloudspak.</p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'security' && (
                                <div className="v-card space-y-8">
                                    <h3 className="text-mono-label text-white capitalize">Rate Limiting</h3>
                                    <div className="grid grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-mono-label !text-[10px]">Window (ms)</label>
                                            <input
                                                type="number"
                                                value={settings.rate_limit_window_ms}
                                                onChange={(e) => setSettings({ ...settings, rate_limit_window_ms: Number(e.target.value) })}
                                                className="v-input w-full"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-mono-label !text-[10px]">Max Requests</label>
                                            <input
                                                type="number"
                                                value={settings.rate_limit_max_req}
                                                onChange={(e) => setSettings({ ...settings, rate_limit_max_req: Number(e.target.value) })}
                                                className="v-input w-full"
                                            />
                                        </div>
                                    </div>

                                    <h3 className="text-mono-label text-white pt-6 border-t border-white/5 capitalize">Token Lifetimes</h3>
                                    <div className="grid grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-mono-label !text-[10px]">Access Token (e.g. 1h, 24h)</label>
                                            <input
                                                type="text"
                                                value={settings.access_token_expiry}
                                                onChange={(e) => setSettings({ ...settings, access_token_expiry: e.target.value })}
                                                className="v-input w-full font-mono"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-mono-label !text-[10px]">Refresh Token (e.g. 7d, 30d)</label>
                                            <input
                                                type="text"
                                                value={settings.refresh_token_expiry}
                                                onChange={(e) => setSettings({ ...settings, refresh_token_expiry: e.target.value })}
                                                className="v-input w-full font-mono"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'emails' && (
                                <div className="v-card space-y-8">
                                    <h3 className="text-mono-label text-white capitalize">Transactional Emails</h3>
                                    <div className="space-y-4">
                                        <label className="text-mono-label !text-[10px]">Resend API Key</label>
                                        <input
                                            type="password"
                                            value={settings.resend_api_key}
                                            onChange={(e) => setSettings({ ...settings, resend_api_key: e.target.value })}
                                            className="v-input w-full font-mono"
                                            placeholder="re_..."
                                        />
                                        <p className="text-[10px] text-gray-600 lowercase">routing for verification and recovery emails.</p>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'danger' && (
                                <div className="v-card !border-red-500/20 bg-red-500/[0.02] space-y-6">
                                    <h3 className="text-mono-label text-red-500 capitalize">Terminal Action</h3>
                                    <p className="text-sm text-gray-400 lowercase leading-relaxed">permanently delete this environment and all associated data. this action is immediate and irreversible.</p>
                                    <button
                                        onClick={() => setShowConfirmDelete(true)}
                                        className="px-6 py-3 border border-red-500/40 text-red-500 text-xs font-bold uppercase tracking-widest hover:bg-red-500/10 rounded-lg transition-all"
                                    >
                                        Delete Project
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            <ConfirmationToast
                show={showConfirmKey}
                title="Regenerate API Key"
                message="All existing tokens using this key will be revoked immediately."
                onConfirm={performRotateKey}
                onCancel={() => setShowConfirmKey(false)}
                confirmText="Rotate"
                isLoading={rotating}
            />

            <ConfirmationToast
                show={showConfirmDelete}
                title="Destroy Project"
                message={`Are you sure? this will wipe ${activeProject.name} from the system.`}
                onConfirm={performDeleteProject}
                onCancel={() => setShowConfirmDelete(false)}
                confirmText="Destroy"
                isLoading={deleting}
            />
        </div>
    )
}

import {
    RiSettings4Line,
    RiShieldLine,
    RiMailLine,
    RiDeleteBinLine,
    RiSaveLine,
    RiRefreshLine,
    RiFileCopyLine,
    RiCheckLine,
    RiDatabase2Line
} from 'react-icons/ri'