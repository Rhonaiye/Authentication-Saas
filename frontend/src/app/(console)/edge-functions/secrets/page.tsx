'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import {
    Key, Shield, Plus, Trash2, Edit,
    ArrowLeft, AlertCircle, Eye, EyeOff,
    Save, X, Lock, Info
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface Secret {
    name: string
    value: string // Usually masked or hidden after creation
    updated_at: string
}

export default function EdgeFunctionSecretsPage() {
    const { activeProject } = useProject()
    const router = useRouter()
    const projectId = activeProject?.id

    const [secrets, setSecrets] = useState<Secret[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [showModal, setShowModal] = useState(false)
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
    const [formData, setFormData] = useState({ name: '', value: '' })
    const [submitting, setSubmitting] = useState(false)
    const [showValue, setShowValue] = useState(false)

    useEffect(() => {
        if (projectId) {
            loadSecrets()
        }
    }, [projectId])

    const loadSecrets = async () => {
        if (!projectId) return
        try {
            setLoading(true)
            const res = await apiSvc.listFunctionSecrets(projectId)
            setSecrets(res.data.secrets || [])
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to load secrets')
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!projectId) return
        setSubmitting(true)
        try {
            if (modalMode === 'create') {
                await apiSvc.createFunctionSecret(projectId, formData)
            } else {
                await apiSvc.updateFunctionSecret(projectId, formData.name, { value: formData.value })
            }
            setShowModal(false)
            setFormData({ name: '', value: '' })
            await loadSecrets()
        } catch (err: any) {
            setError(err.response?.data?.error || 'Operation failed')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async (name: string) => {
        if (!projectId || !confirm(`Delete secret "${name}"? This cannot be undone.`)) return
        try {
            await apiSvc.deleteFunctionSecret(projectId, name)
            setSecrets(s => s.filter(x => x.name !== name))
        } catch (err) {
            // handle error
        }
    }

    if (!activeProject) {
        return <div className="p-8 text-white/40">No project selected.</div>
    }

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => router.push('/edge-functions')}
                        className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white transition-all"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-white flex items-center gap-3 italic">
                            Secret <span className="text-blue-500">Vault.</span>
                        </h1>
                        <p className="text-white/40 text-sm mt-1">Manage environment variables and sensitive keys securely.</p>
                    </div>
                </div>
                <button
                    onClick={() => {
                        setModalMode('create')
                        setFormData({ name: '', value: '' })
                        setShowModal(true)
                    }}
                    className="flex items-center gap-2 bg-white text-black px-6 py-2.5 rounded-full font-bold hover:bg-neutral-200 transition-all active:scale-95 shadow-lg shadow-white/5"
                >
                    <Plus className="w-5 h-5" /> Add Secret
                </button>
            </div>

            {/* Info Box */}
            <div className="bg-blue-500/5 border border-blue-500/10 rounded-3xl p-6 flex gap-4 text-blue-400">
                <div className="pt-1"><Info className="w-5 h-5 shrink-0" /></div>
                <div className="space-y-1">
                    <p className="font-bold text-sm">How to use</p>
                    <p className="text-xs text-blue-400/80 leading-relaxed font-mono">
                        Secrets are injected into your Edge Functions via <span className="text-blue-200">process.env</span> or the <span className="text-blue-200">env</span> argument.
                        Example: <span className="text-blue-200">const key = env.STRIPE_KEY;</span>
                    </p>
                </div>
            </div>

            {/* Secrets List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-2xl bg-white/5 animate-pulse" />)}
                    </div>
                ) : secrets.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {secrets.map((secret) => (
                            <div key={secret.name} className="bg-neutral-900/50 border border-white/10 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:border-white/20 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 group-hover:text-blue-400 transition-all">
                                        <Lock className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white font-mono">{secret.name}</h3>
                                        <p className="text-xs text-white/20">{new Date(secret.updated_at).toLocaleString()}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setModalMode('edit')
                                            setFormData({ name: secret.name, value: '' })
                                            setShowModal(true)
                                        }}
                                        className="p-3 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-all"
                                    >
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(secret.name)}
                                        className="p-3 rounded-xl hover:bg-red-500/10 text-white/40 hover:text-red-500 transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white/5 border border-white/5 rounded-[40px] p-20 text-center space-y-6">
                        <Lock className="w-12 h-12 text-white/10 mx-auto" />
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold text-white opacity-40">No secrets found</h3>
                            <p className="text-white/20 text-sm">Add sensitive configuration values here to use them in your functions.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setShowModal(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-md bg-neutral-900 border border-white/10 rounded-[32px] p-8 space-y-6 overflow-hidden shadow-2xl"
                        >
                            <div className="space-y-2">
                                <h2 className="text-2xl font-bold text-white">{modalMode === 'create' ? 'Define' : 'Update'} Secret</h2>
                                <p className="text-white/40 text-sm">Secrets are write-only. You cannot view them after saving.</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase tracking-widest text-white/30 ml-1">Key Name</label>
                                    <input
                                        required
                                        disabled={modalMode === 'edit'}
                                        placeholder="e.g. STRIPE_API_KEY"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase().replace(/ /g, '_') })}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white font-mono focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:opacity-40"
                                    />
                                </div>

                                <div className="space-y-1.5 relative">
                                    <label className="text-xs font-bold uppercase tracking-widest text-white/30 ml-1">Value</label>
                                    <div className="relative">
                                        <input
                                            required
                                            type={showValue ? 'text' : 'password'}
                                            placeholder={modalMode === 'edit' ? '••••••••••••' : 'Enter secret value'}
                                            value={formData.value}
                                            onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white font-mono focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowValue(!showValue)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-white/20 hover:text-white transition-colors"
                                        >
                                            {showValue ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 py-3 text-white/40 font-bold hover:text-white transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="flex-1 bg-white text-black py-3 rounded-full font-bold hover:bg-neutral-200 transition-all flex items-center justify-center shadow-lg shadow-white/5"
                                    >
                                        {submitting ? 'Saving...' : 'Save Secret'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
