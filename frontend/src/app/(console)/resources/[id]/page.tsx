'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
    Database,
    ArrowLeft,
    Trash,
    Code,
    CheckCircle2,
    Copy,
    Plus,
    Search,
    RefreshCw,
    Edit2,
    XCircle,
    ChevronLeft,
    ChevronRight,
    Shield,
    ToggleRight,
    Link2
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function ResourceDetailsPage() {
    const router = useRouter()
    const { id: resourceId } = useParams()
    const { activeProject } = useProject()

    const [resource, setResource] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState(false)
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [copiedContent, setCopiedContent] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'schema' | 'data'>('schema')

    // Data Management State
    const [data, setData] = useState<any[]>([])
    const [dataLoading, setDataLoading] = useState(false)
    const [editingRecord, setEditingRecord] = useState<any>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [formData, setFormData] = useState<any>({})
    const [searchTerm, setSearchTerm] = useState('')

    // Pagination State
    const [offset, setOffset] = useState(0)
    const [limit] = useState(25) // Page size
    const [total, setTotal] = useState(0)

    useEffect(() => {
        if (activeProject && resourceId) {
            fetchResource()
        }
    }, [activeProject, resourceId])

    useEffect(() => {
        if (activeTab === 'data' && resource) {
            setOffset(0) // Reset to first page on tab switch
            fetchData(0)
        }
    }, [activeTab, resource])

    // Fetch data when offset or searchTerm changes (debounced search handled by user input pattern)
    useEffect(() => {
        if (activeTab === 'data' && resource) {
            const delayDebounceFn = setTimeout(() => {
                fetchData(offset)
            }, 300)

            return () => clearTimeout(delayDebounceFn)
        }
    }, [offset, searchTerm])

    const fetchResource = async () => {
        try {
            setLoading(true)
            const res = await apiSvc.getResource(activeProject!.id, resourceId as string)
            setResource(res.data.data)
        } catch (error: any) {
            setMsg({ type: 'error', text: error.response?.data?.error || 'Failed to fetch resource details' })
        } finally {
            setLoading(false)
        }
    }

    const fetchData = async (currentOffset: number = offset) => {
        if (!resource) return
        try {
            setDataLoading(true)
            const res = await apiSvc.listResourceData(activeProject!.id, resource.name, activeProject!.api_key, {
                offset: currentOffset,
                limit,
                search: searchTerm
            })
            setData(res.data.data || [])
            if (res.data.pagination) {
                setTotal(res.data.pagination.total)
            }
        } catch (error: any) {
            console.error('Failed to fetch data:', error)
        } finally {
            setDataLoading(false)
        }
    }

    const handleSaveData = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setDataLoading(true)
            if (editingRecord) {
                await apiSvc.updateResourceData(activeProject!.id, resource.name, editingRecord._id, formData, activeProject!.api_key)
                setMsg({ type: 'success', text: 'Record updated successfully' })
            } else {
                await apiSvc.createResourceData(activeProject!.id, resource.name, formData, activeProject!.api_key)
                setMsg({ type: 'success', text: 'Record created successfully' })
            }
            setEditingRecord(null)
            setIsCreating(false)
            setFormData({})
            fetchData()
        } catch (error: any) {
            setMsg({ type: 'error', text: error.response?.data?.error || 'Failed to save record' })
        } finally {
            setDataLoading(false)
        }
    }

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [showDeleteRecConfirm, setShowDeleteRecConfirm] = useState(false)
    const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null)

    const handleDeleteData = (id: string) => {
        setDeletingRecordId(id)
        setShowDeleteRecConfirm(true)
    }

    const performDeleteRecord = async () => {
        if (!deletingRecordId || !resource) return
        try {
            setDataLoading(true)
            setShowDeleteRecConfirm(false)
            await apiSvc.deleteResourceData(activeProject!.id, resource.name, deletingRecordId, activeProject!.api_key)
            setMsg({ type: 'success', text: 'Record deleted' })
            fetchData()
        } catch (error: any) {
            setMsg({ type: 'error', text: error.response?.data?.error || 'Failed to delete record' })
        } finally {
            setDataLoading(false)
            setDeletingRecordId(null)
        }
    }

    const handleDelete = () => {
        setShowDeleteConfirm(true)
    }

    const performDelete = async () => {
        if (!resource) return
        setDeleting(true)
        setShowDeleteConfirm(false)
        setMsg({ type: '', text: '' })
        try {
            await apiSvc.deleteResource(activeProject!.id, resourceId as string)
            router.push('/resources')
        } catch (error: any) {
            setMsg({ type: 'error', text: error.response?.data?.error || 'Failed to delete resource' })
            setDeleting(false)
        }
    }

    const copyToClipboard = (text: string, type: string) => {
        navigator.clipboard.writeText(text)
        setCopiedContent(type)
        setTimeout(() => setCopiedContent(null), 2000)
    }

    if (!activeProject || loading) {
        return <div className="p-10 text-[#444] text-sm animate-pulse">Loading project data...</div>
    }

    if (!resource) {
        return <div className="p-10 text-red-400 text-sm">Resource not found.</div>
    }

    const baseUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'}/projects/${activeProject.id}/resources/${resource.name}`

    const filteredData = data.filter(item =>
        Object.values(item).some(val =>
            String(val).toLowerCase().includes(searchTerm.toLowerCase())
        )
    )

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20">
            <Link
                href="/resources"
                className="inline-flex items-center gap-2 text-[#666] hover:text-white transition-colors text-xs font-medium"
            >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Resources
            </Link>

            <header className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-[#1f1f1f]">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-black border border-[#1f1f1f] rounded flex items-center justify-center">
                        <Database className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <div className="flex items-center gap-3">
                            <h2 className="text-2xl font-bold tracking-tight">{resource.displayName}</h2>
                            <div className="flex gap-1.5">
                                {resource.rowLevelSecurity?.enabled && (
                                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-bold uppercase tracking-wider">
                                        <Shield className="w-2.5 h-2.5" /> RLS
                                    </div>
                                )}
                                {resource.softDelete && (
                                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[9px] font-bold uppercase tracking-wider">
                                        <ToggleRight className="w-2.5 h-2.5" /> Soft Delete
                                    </div>
                                )}
                                <span className="bg-white text-black text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">v1.0</span>
                            </div>
                        </div>
                        <p className="text-[#666] text-sm mt-1">{resource.description || `/${resource.name} endpoint collection`}</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex items-center gap-2 px-4 py-1.5 rounded-md text-[#666] hover:text-red-500 hover:bg-red-500/5 transition-all text-[13px] font-semibold border border-[#1f1f1f] hover:border-red-500/20 disabled:opacity-50"
                    >
                        <Trash className="w-3.5 h-3.5" />
                        {deleting ? 'Delete Model' : 'Delete Model'}
                    </button>
                    <button
                        onClick={() => router.push(`/resources/${resource._id}/edit`)}
                        className="bg-white text-black px-4 py-1.5 rounded-md text-[13px] font-semibold hover:bg-[#eaeaea]"
                    >
                        Edit Schema
                    </button>
                </div>
            </header>

            {/* Tabs */}
            <div className="flex gap-8 border-b border-[#1f1f1f]">
                {[
                    { id: 'schema', label: 'Schema Structure' },
                    { id: 'data', label: 'Data Viewer' }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={cn(
                            "pb-4 px-1 text-sm font-bold uppercase tracking-widest transition-all relative",
                            activeTab === tab.id ? "text-white" : "text-[#444] hover:text-[#888]"
                        )}
                    >
                        {tab.label}
                        {activeTab === tab.id && (
                            <motion.div layoutId="resource-active-tab" className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-white" />
                        )}
                    </button>
                ))}
            </div>

            {msg.text && (
                <div className={cn("p-4 rounded-md text-sm font-medium border", msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500")}>
                    {msg.text}
                </div>
            )}

            <AnimatePresence mode="wait">
                {activeTab === 'schema' ? (
                    <motion.div
                        key="schema"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
                    >
                        {/* Schema Definition */}
                        <div className="space-y-6">
                            <div className="space-y-4">
                                <h3 className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Field Definitions</h3>
                                <div className="border border-[#1f1f1f] rounded-lg overflow-hidden divide-y divide-[#1f1f1f]">
                                    {resource.fields.map((field: any, idx: number) => (
                                        <div key={idx} className="flex items-center justify-between p-4 bg-black">
                                            <div>
                                                <h4 className="text-[13px] font-bold text-white">{field.name}</h4>
                                                <p className="text-[11px] text-[#666] font-mono mt-0.5 uppercase tracking-tighter">
                                                    Type: <span className="text-[#888]">{field.type}</span>
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                {field.unique && (
                                                    <span className="text-[9px] uppercase font-bold text-yellow-500/80 bg-yellow-500/5 px-1.5 py-0.5 border border-yellow-500/10 rounded">Unique</span>
                                                )}
                                                {field.required ? (
                                                    <span className="text-[10px] uppercase font-bold text-red-500/80 bg-red-500/5 px-2 py-0.5 border border-red-500/10 rounded">Required</span>
                                                ) : (
                                                    <span className="text-[10px] uppercase font-bold text-[#444] px-2 py-0.5 border border-[#1f1f1f] rounded">Optional</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Relationships Section */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Relationships</h3>
                                    <Link2 className="w-3.5 h-3.5 text-[#444]" />
                                </div>
                                {resource.relationships?.length > 0 ? (
                                    <div className="border border-[#1f1f1f] rounded-lg overflow-hidden divide-y divide-[#1f1f1f]">
                                        {resource.relationships.map((rel: any, idx: number) => (
                                            <div key={idx} className="p-4 bg-black flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2 bg-white/5 rounded">
                                                        <Link2 className="w-3.5 h-3.5 text-white/50" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-[13px] font-bold text-white">{rel.name}</h4>
                                                        <p className="text-[11px] text-[#666] font-mono mt-0.5 uppercase tracking-tighter">
                                                            {rel.type} → <span className="text-blue-400">{rel.targetResource}</span>
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="text-[10px] font-mono text-[#444] bg-[#0a0a0a] px-2 py-1 rounded border border-[#1f1f1f]">
                                                    FK: {rel.foreignKey || `${rel.name}_id`}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-8 border border-dashed border-[#1f1f1f] rounded-lg text-center">
                                        <p className="text-[11px] text-[#444] uppercase tracking-widest">No relationships defined</p>
                                    </div>
                                )}
                            </div>

                            {/* RLS Policy Detail (if enabled) */}
                            {resource.rowLevelSecurity?.enabled && (
                                <div className="space-y-4">
                                    <h3 className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Access Control Policy</h3>
                                    <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-lg">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Shield className="w-3.5 h-3.5 text-blue-400" />
                                            <span className="text-xs text-blue-400 font-bold uppercase tracking-wider">Active Row-Level Security</span>
                                        </div>
                                        <p className="text-[11px] text-blue-400/60 leading-relaxed">
                                            Data is restricted to owners using the <strong>{resource.rowLevelSecurity.ownerField}</strong> field.
                                            {resource.rowLevelSecurity.ownerOnly && " Strict owner-only access is enforced."}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* API Usage */}
                        <div className="space-y-4">
                            <h3 className="text-[11px] font-bold text-[#444] uppercase tracking-wider">API Implementation</h3>
                            <div className="v-card !p-6 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">Endpoint Base</label>
                                    <div className="flex items-center gap-2 bg-[#050505] p-3 rounded border border-[#1f1f1f] group relative">
                                        <span className="font-mono text-[11px] text-white truncate max-w-[85%]">{baseUrl}</span>
                                        <button
                                            onClick={() => copyToClipboard(baseUrl, 'url')}
                                            className="absolute right-3 text-[#444] hover:text-white transition-colors"
                                        >
                                            {copiedContent === 'url' ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">Methods</label>
                                    <div className="border border-[#1f1f1f] rounded overflow-hidden">
                                        <table className="w-full text-left text-[10px] font-mono">
                                            <tbody className="divide-y divide-[#1f1f1f]">
                                                {[
                                                    { m: 'GET', p: '/', d: 'List all' },
                                                    { m: 'POST', p: '/', d: 'Create' },
                                                    { m: 'GET', p: '/:id', d: 'Retrieve' },
                                                    { m: 'PUT', p: '/:id', d: 'Update' },
                                                    { m: 'DELETE', p: '/:id', d: 'Remove' }
                                                ].map(x => (
                                                    <tr key={x.m + x.p} className="hover:bg-[#050505] transition-colors">
                                                        <td className="p-2.5 px-4 font-bold text-white w-20">{x.m}</td>
                                                        <td className="p-2.5 text-[#888]">{x.p}</td>
                                                        <td className="p-2.5 text-[#444] text-right pr-4">{x.d}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">Example Request</label>
                                    <div className="bg-[#050505] p-4 rounded border border-[#1f1f1f] relative group">
                                        <pre className="font-mono text-[10px] text-[#666] whitespace-pre-wrap leading-relaxed truncate">
                                            {`curl -X POST ${baseUrl} \\
  -H "Authorization: Bearer <API_KEY>" \\
  -d '{
${resource.fields.slice(0, 3).map((f: any) => `    "${f.name}": ...`).join(',\n')}
  }'`}
                                        </pre>
                                        <button
                                            onClick={() => copyToClipboard(`curl...`, 'curl')}
                                            className="absolute top-3 right-3 text-[#444] hover:text-white opacity-0 group-hover:opacity-100 transition-all"
                                        >
                                            {copiedContent === 'curl' ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="data"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-6"
                    >
                        {/* Record Form Section - Section Adding Pattern */}
                        <AnimatePresence>
                            {(isCreating || editingRecord) && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                >
                                    <div className="v-card mb-8 border-blue-500/20 bg-blue-500/[0.02]">
                                        <div className="flex items-center justify-between mb-8">
                                            <h3 className="text-sm font-bold flex items-center gap-2">
                                                <Database className="w-4 h-4 text-blue-500" />
                                                {editingRecord ? 'Modify Record' : 'Add New Entry'}
                                            </h3>
                                            <button
                                                onClick={() => { setIsCreating(false); setEditingRecord(null); setFormData({}); }}
                                                className="text-[10px] font-bold text-[#444] hover:text-white uppercase tracking-widest"
                                            >
                                                Dismiss
                                            </button>
                                        </div>

                                        <form onSubmit={handleSaveData} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {resource.fields.map((field: any) => (
                                                <div key={field.name} className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider flex items-center gap-2">
                                                        {field.name}
                                                        {field.required && <span className="text-red-500/80 font-black">*</span>}
                                                    </label>

                                                    {field.name === 'password' || field.hidden ? (
                                                        <input
                                                            type="password"
                                                            required={field.required && !editingRecord}
                                                            value={formData[field.name] || ''}
                                                            onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                                                            className="v-input w-full"
                                                            placeholder="••••••••"
                                                        />
                                                    ) : field.type === 'string' || field.type === 'email' ? (
                                                        <input
                                                            type="text"
                                                            required={field.required}
                                                            value={formData[field.name] || ''}
                                                            onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                                                            className="v-input w-full"
                                                            placeholder={`Enter ${field.name}...`}
                                                        />
                                                    ) : field.type === 'number' ? (
                                                        <input
                                                            type="number"
                                                            required={field.required}
                                                            value={formData[field.name] || ''}
                                                            onChange={e => setFormData({ ...formData, [field.name]: Number(e.target.value) })}
                                                            className="v-input w-full"
                                                            placeholder="0"
                                                        />
                                                    ) : field.type === 'boolean' ? (
                                                        <select
                                                            value={formData[field.name]?.toString() || 'false'}
                                                            onChange={e => setFormData({ ...formData, [field.name]: e.target.value === 'true' })}
                                                            className="v-input w-full appearance-none bg-[#0a0a0a]"
                                                        >
                                                            <option value="true">True</option>
                                                            <option value="false">False</option>
                                                        </select>
                                                    ) : (
                                                        <textarea
                                                            required={field.required}
                                                            value={formData[field.name] || ''}
                                                            onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                                                            className="v-input w-full min-h-[42px] py-2"
                                                            placeholder="..."
                                                        />
                                                    )}
                                                </div>
                                            ))}

                                            <div className="flex items-end gap-3 lg:col-span-1">
                                                <button
                                                    type="submit"
                                                    disabled={dataLoading}
                                                    className="button-primary flex-1 h-[42px] font-black uppercase text-[10px] tracking-widest"
                                                >
                                                    {dataLoading ? 'Processing...' : (editingRecord ? 'Commit Changes' : 'Append Record')}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => { setIsCreating(false); setEditingRecord(null); setFormData({}); }}
                                                    className="h-[42px] px-6 border border-[#1f1f1f] rounded-lg text-[#444] hover:text-white transition-colors"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="relative w-full md:w-96">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" />
                                <input
                                    type="text"
                                    placeholder="Search directory..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="v-input pl-10 h-10 w-full"
                                />
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => fetchData()}
                                    className="p-2 border border-[#1f1f1f] rounded text-[#444] hover:text-white hover:bg-[#111] transition-all"
                                >
                                    <RefreshCw className={cn("w-4 h-4", dataLoading && "animate-spin")} />
                                </button>
                                {resource.name !== 'users' && resource.name !== 'user' && (
                                    <button
                                        onClick={() => {
                                            setIsCreating(!isCreating)
                                            setEditingRecord(null)
                                            setFormData({})
                                        }}
                                        className={cn(
                                            "px-4 py-2 rounded-lg font-black text-[11px] uppercase tracking-widest transition-all flex items-center gap-2",
                                            isCreating ? "bg-white text-black" : "bg-[#111] text-white border border-[#1f1f1f] hover:border-[#333]"
                                        )}
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        {isCreating ? 'Close Form' : 'Add Record'}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="border border-[#1f1f1f] rounded-lg overflow-hidden bg-[#050505] overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left min-w-[800px]">
                                <thead className="bg-[#0a0a0a] border-b border-[#1f1f1f]">
                                    <tr>
                                        {resource.fields.filter((f: any) => !f.hidden && f.name !== 'password').map((field: any) => (
                                            <th key={field.name} className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">{field.name}</th>
                                        ))}
                                        <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Created</th>
                                        <th className="px-6 py-3 text-right"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1f1f1f]">
                                    {dataLoading && data.length === 0 ? (
                                        <tr>
                                            <td colSpan={resource.fields.length + 2} className="px-6 py-20 text-center text-[#444] text-sm animate-pulse font-mono uppercase tracking-widest">Hydrating data stream...</td>
                                        </tr>
                                    ) : data.length === 0 ? (
                                        <tr>
                                            <td colSpan={resource.fields.length + 2} className="px-6 py-24 text-center">
                                                <div className="flex flex-col items-center opacity-20">
                                                    <Database className="w-10 h-10 mb-4" />
                                                    <p className="text-sm font-medium">No records found matching your query.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        data.map((record) => (
                                            <tr key={record._id} className="hover:bg-white/[0.01] transition-colors group">
                                                {resource.fields.filter((f: any) => !f.hidden && f.name !== 'password').map((field: any) => (
                                                    <td key={field.name} className="px-6 py-4">
                                                        <span className="text-[13px] text-white font-bold truncate max-w-[200px] block leading-none">
                                                            {record[field.name]?.toString() || '-'}
                                                        </span>
                                                    </td>
                                                ))}
                                                <td className="px-6 py-4">
                                                    <span className="text-[11px] text-[#444] font-medium font-mono">
                                                        {new Date(record.createdAt).toLocaleDateString()}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={() => {
                                                                setEditingRecord(record)
                                                                setFormData(record)
                                                                setIsCreating(false)
                                                            }}
                                                            className="p-1.5 text-[#444] hover:text-white hover:bg-white/5 rounded transition-all"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteData(record._id)}
                                                            className="p-1.5 text-[#222] hover:text-red-500 hover:bg-red-500/10 rounded transition-all"
                                                        >
                                                            <Trash className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        {total > 0 && (
                            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 border border-[#1f1f1f] rounded-lg bg-[#050505]">
                                <div className="text-[11px] font-bold text-[#444] uppercase tracking-widest">
                                    Showing <span className="text-white">{Math.min(offset + 1, total)}</span> to <span className="text-white">{Math.min(offset + data.length, total)}</span> of <span className="text-white">{total}</span> results
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        disabled={offset === 0}
                                        onClick={() => setOffset(Math.max(0, offset - limit))}
                                        className="p-2 border border-[#1f1f1f] rounded-lg text-[#666] hover:text-white disabled:opacity-30 disabled:hover:text-[#666] transition-all"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <div className="flex gap-1">
                                        {Array.from({ length: Math.min(5, Math.ceil(total / limit)) }).map((_, i) => {
                                            const pageOffset = i * limit
                                            const isCurrent = offset === pageOffset
                                            return (
                                                <button
                                                    key={i}
                                                    onClick={() => setOffset(pageOffset)}
                                                    className={cn(
                                                        "w-8 h-8 rounded-lg text-[11px] font-bold transition-all border",
                                                        isCurrent ? "bg-white text-black border-white" : "text-[#444] border-[#1f1f1f] hover:border-[#333] hover:text-[#888]"
                                                    )}
                                                >
                                                    {i + 1}
                                                </button>
                                            )
                                        })}
                                        {Math.ceil(total / limit) > 5 && <span className="text-[#333] px-2 self-end pb-1">...</span>}
                                    </div>
                                    <button
                                        disabled={offset + limit >= total}
                                        onClick={() => setOffset(offset + limit)}
                                        className="p-2 border border-[#1f1f1f] rounded-lg text-[#666] hover:text-white disabled:opacity-30 disabled:hover:text-[#666] transition-all"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}

                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmationToast
                show={showDeleteConfirm}
                title="Delete Resource Model"
                message="Are you sure you want to permanently delete this resource model? This will remove the endpoint and all its data FOREVER."
                onConfirm={performDelete}
                onCancel={() => setShowDeleteConfirm(false)}
                confirmText="Delete Model"
                isLoading={deleting}
            />

            <ConfirmationToast
                show={showDeleteRecConfirm}
                title="Delete Record"
                message="Are you sure you want to delete this specific data entry? This action cannot be reversed."
                onConfirm={performDeleteRecord}
                onCancel={() => {
                    setShowDeleteRecConfirm(false)
                    setDeletingRecordId(null)
                }}
                confirmText="Delete Record"
                isLoading={dataLoading}
            />
        </div>
    )
}
