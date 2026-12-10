'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
    Database,
    Plus,
    ArrowLeft,
    Trash,
    Shield,
    Link2,
    ToggleLeft,
    ToggleRight,
    Key,
    Eye,
    EyeOff,
    Save
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface FieldForm {
    name: string
    type: string
    required: boolean
    unique: boolean
    index: boolean
    hidden: boolean
}

interface RelationshipForm {
    name: string
    type: 'oneToOne' | 'oneToMany' | 'manyToMany'
    targetResource: string
    foreignKey: string
}

export default function EditResourcePage() {
    const router = useRouter()
    const { id } = useParams()
    const { activeProject } = useProject()

    const [saving, setSaving] = useState(false)
    const [loading, setLoading] = useState(true)
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [activeTab, setActiveTab] = useState<'fields' | 'relations' | 'policies'>('fields')
    const [resources, setResources] = useState<any[]>([])

    const [form, setForm] = useState({
        displayName: '',
        name: '',
        description: '',
        softDelete: false,
        rowLevelSecurity: {
            enabled: false,
            ownerField: '_createdBy',
            ownerOnly: false
        },
        fields: [] as FieldForm[],
        relationships: [] as RelationshipForm[],
        permissions: {
            canCreate: [] as string[],
            canRead: [] as string[],
            canUpdate: [] as string[],
            canDelete: [] as string[]
        }
    })

    useEffect(() => {
        if (activeProject && id) {
            fetchData()
        }
    }, [activeProject, id])

    const fetchData = async () => {
        setLoading(true)
        try {
            const [resourceRes, resourcesRes] = await Promise.all([
                apiSvc.getResource(activeProject!.id, id as string),
                apiSvc.listResources(activeProject!.id)
            ])

            const resource = resourceRes.data.data
            setForm({
                displayName: resource.displayName || '',
                name: resource.name || '',
                description: resource.description || '',
                softDelete: resource.softDelete || false,
                rowLevelSecurity: resource.rowLevelSecurity || {
                    enabled: false,
                    ownerField: '_createdBy',
                    ownerOnly: false
                },
                fields: resource.fields || [],
                relationships: resource.relationships || [],
                permissions: resource.permissions || {
                    canCreate: [],
                    canRead: [],
                    canUpdate: [],
                    canDelete: []
                }
            })
            setResources(resourcesRes.data.data || [])
        } catch (error) {
            console.error('Failed to fetch resource data:', error)
            setMsg({ type: 'error', text: 'Failed to load resource definition.' })
        } finally {
            setLoading(false)
        }
    }

    const handleAddField = () => {
        setForm(prev => ({
            ...prev,
            fields: [...prev.fields, { name: '', type: 'string', required: false, unique: false, index: false, hidden: false }]
        }))
    }

    const handleRemoveField = (idx: number) => {
        setForm(prev => ({
            ...prev,
            fields: prev.fields.filter((_, i) => i !== idx)
        }))
    }

    const handleFieldChange = (idx: number, key: string, val: any) => {
        const newFields = [...form.fields]
        newFields[idx] = { ...newFields[idx], [key]: val }
        setForm(prev => ({ ...prev, fields: newFields }))
    }

    const handleAddRelationship = () => {
        setForm(prev => ({
            ...prev,
            relationships: [...prev.relationships, { name: '', type: 'oneToMany', targetResource: '', foreignKey: '' }]
        }))
    }

    const handleRemoveRelationship = (idx: number) => {
        setForm(prev => ({
            ...prev,
            relationships: prev.relationships.filter((_, i) => i !== idx)
        }))
    }

    const handleRelChange = (idx: number, key: string, val: any) => {
        const newRels = [...form.relationships]
        newRels[idx] = { ...newRels[idx], [key]: val }
        setForm(prev => ({ ...prev, relationships: newRels }))
    }

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeProject || !id) return

        if (!form.displayName || !form.name || form.fields.length === 0) {
            setMsg({ type: 'error', text: 'Display Name, API Slug, and at least 1 field are required.' })
            return
        }

        setSaving(true)
        setMsg({ type: '', text: '' })
        try {
            const payload = {
                ...form,
                relationships: form.relationships.filter(r => r.name && r.targetResource)
            }
            await apiSvc.updateResource(activeProject.id, id as string, payload)
            setMsg({ type: 'success', text: 'Resource updated successfully!' })
            setTimeout(() => {
                router.push(`/resources/${id}`)
            }, 1000)
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update resource.' })
            setSaving(false)
        }
    }

    if (!activeProject || loading) return (
        <div className="flex items-center justify-center p-20">
            <div className="text-white animate-pulse font-bold tracking-widest uppercase text-xs">Syncing Schema...</div>
        </div>
    )

    return (
        <div className="max-w-4xl mx-auto space-y-8 pt-4 pb-20">
            <Link
                href={`/resources/${id}`}
                className="inline-flex items-center gap-2 text-[#666] hover:text-white transition-colors text-xs font-medium"
            >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Details
            </Link>

            <header className="pb-6 border-b border-[#1f1f1f] flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Edit Data Model</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Modify the core schema for <span className="text-white font-medium">{form.displayName}</span>.
                    </p>
                </div>
                <div className="bg-[#0a0a0a] border border-[#1f1f1f] px-3 py-1.5 rounded-lg flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-[#444]" />
                    <code className="text-xs font-mono text-white">/{form.name}</code>
                </div>
            </header>

            {msg.text && (
                <div className={cn("p-4 rounded-md text-sm font-medium border", msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500")}>
                    {msg.text}
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-12">
                {/* Basic Configuration */}
                <div className="space-y-6">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Configuration</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">Display Name</label>
                            <input
                                required
                                value={form.displayName}
                                onChange={e => setForm({ ...form, displayName: e.target.value })}
                                placeholder="e.g. BlogPost"
                                className="v-input w-full"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">API Slug (Read Only)</label>
                            <input
                                readOnly
                                value={form.name}
                                className="v-input w-full font-mono text-xs opacity-50 cursor-not-allowed"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-[#444] uppercase tracking-tighter">Description</label>
                        <textarea
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                            placeholder="Optional context for this model..."
                            className="v-input w-full h-24 resize-none"
                        />
                    </div>

                    {/* Feature Toggles */}
                    <div className="flex flex-wrap gap-4">
                        <button
                            type="button"
                            onClick={() => setForm(prev => ({ ...prev, softDelete: !prev.softDelete }))}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all",
                                form.softDelete
                                    ? "bg-yellow-500/5 border-yellow-500/20 text-yellow-500"
                                    : "bg-[#0a0a0a] border-[#1f1f1f] text-[#666] hover:text-white hover:border-[#333]"
                            )}
                        >
                            {form.softDelete ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            Soft Delete
                        </button>

                        <button
                            type="button"
                            onClick={() => setForm(prev => ({
                                ...prev,
                                rowLevelSecurity: {
                                    enabled: !prev.rowLevelSecurity.enabled,
                                    ownerField: '_createdBy',
                                    ownerOnly: true
                                }
                            }))}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all",
                                form.rowLevelSecurity.enabled
                                    ? "bg-blue-500/5 border-blue-500/20 text-blue-500"
                                    : "bg-[#0a0a0a] border-[#1f1f1f] text-[#666] hover:text-white hover:border-[#333]"
                            )}
                        >
                            <Shield className="w-4 h-4" />
                            {form.rowLevelSecurity.enabled ? 'Linked to Project Users' : 'Link to Project Users (RLS)'}
                        </button>
                    </div>

                    {/* RLS Config (conditional) */}
                    {form.rowLevelSecurity.enabled && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-lg space-y-4"
                        >
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-blue-500/10 rounded-md">
                                    <Shield className="w-4 h-4 text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-blue-400/90 font-bold uppercase tracking-wider">Smart Access Control Enabled</p>
                                    <p className="text-[11px] text-blue-400/60 mt-0.5">
                                        Users will only be able to CRUD data they created. The system will automatically use the <code className="bg-blue-500/10 px-1 rounded">_createdBy</code> field for filtering.
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-blue-400/60 uppercase">Owner Field</label>
                                    <input
                                        value={form.rowLevelSecurity.ownerField}
                                        onChange={e => setForm(prev => ({
                                            ...prev,
                                            rowLevelSecurity: { ...prev.rowLevelSecurity, ownerField: e.target.value }
                                        }))}
                                        className="v-input w-full font-mono text-xs !bg-blue-500/5 !border-blue-500/20"
                                        placeholder="_createdBy"
                                    />
                                </div>
                                <div className="flex items-end pb-1">
                                    <button
                                        type="button"
                                        onClick={() => setForm(prev => ({
                                            ...prev,
                                            rowLevelSecurity: { ...prev.rowLevelSecurity, ownerOnly: !prev.rowLevelSecurity.ownerOnly }
                                        }))}
                                        className={cn(
                                            "flex items-center gap-2 px-3 py-2 rounded border text-xs font-medium transition-all w-full justify-center",
                                            form.rowLevelSecurity.ownerOnly
                                                ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                                                : "bg-[#0a0a0a] border-[#1f1f1f] text-[#666]"
                                        )}
                                    >
                                        <Key className="w-3 h-3" />
                                        Strict Owner-Only Access: {form.rowLevelSecurity.ownerOnly ? 'ON' : 'OFF'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>

                {/* Tabs: Fields / Relations / Policies */}
                <div className="space-y-6">
                    <div className="flex bg-[#0a0a0a] border border-[#1f1f1f] p-1 rounded-md w-fit">
                        {(['fields', 'relations', 'policies'] as const).map(tab => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setActiveTab(tab)}
                                className={cn(
                                    "px-4 py-1.5 rounded text-[13px] font-medium transition-all capitalize",
                                    activeTab === tab ? "bg-white text-black font-semibold shadow-sm" : "text-[#666] hover:text-[#aaa]"
                                )}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Fields Tab */}
                    {activeTab === 'fields' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Schema Fields</h3>
                                <button
                                    type="button"
                                    onClick={handleAddField}
                                    className="text-xs font-bold text-white bg-[#111] border border-[#1f1f1f] px-4 py-1.5 rounded-md hover:bg-[#161616] transition-all flex items-center gap-2"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Add Field
                                </button>
                            </div>

                            <div className="border border-[#1f1f1f] rounded-lg divide-y divide-[#1f1f1f] overflow-hidden">
                                {form.fields.map((field, idx) => (
                                    <div key={idx} className="p-5 bg-black space-y-4">
                                        <div className="flex flex-col sm:flex-row gap-4">
                                            <div className="flex-1 space-y-1">
                                                <label className="text-[10px] font-bold text-[#444] uppercase">Field Name</label>
                                                <input
                                                    required
                                                    value={field.name}
                                                    onChange={e => handleFieldChange(idx, 'name', e.target.value)}
                                                    placeholder="title"
                                                    className="w-full bg-transparent border-b border-[#1f1f1f] py-1 outline-none focus:border-white transition-all text-sm font-medium"
                                                />
                                            </div>
                                            <div className="w-full sm:w-40 space-y-1">
                                                <label className="text-[10px] font-bold text-[#444] uppercase">Type</label>
                                                <select
                                                    value={field.type}
                                                    onChange={e => handleFieldChange(idx, 'type', e.target.value)}
                                                    className="w-full bg-black border border-[#1f1f1f] rounded px-2 py-1 text-[13px] outline-none h-[32px]"
                                                >
                                                    <option value="string">String</option>
                                                    <option value="number">Number</option>
                                                    <option value="boolean">Boolean</option>
                                                    <option value="date">Date</option>
                                                    <option value="text">Text</option>
                                                    <option value="email">Email</option>
                                                    <option value="enum">Enum</option>
                                                    <option value="array">Array</option>
                                                    <option value="object">Object</option>
                                                    <option value="reference">Reference</option>
                                                    <option value="file">File</option>
                                                </select>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveField(idx)}
                                                className="pt-5 text-[#444] hover:text-red-500 transition-colors self-start"
                                            >
                                                <Trash className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Field Options Row */}
                                        <div className="flex flex-wrap items-center gap-3 pt-1">
                                            {[
                                                { key: 'required', label: 'Required', color: 'text-red-400' },
                                                { key: 'unique', label: 'Unique', color: 'text-yellow-400' },
                                                { key: 'index', label: 'Index', color: 'text-blue-400' },
                                            ].map(opt => (
                                                <label key={opt.key} className="flex items-center gap-1.5 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={(field as any)[opt.key]}
                                                        onChange={e => handleFieldChange(idx, opt.key, e.target.checked)}
                                                        className="w-3.5 h-3.5 rounded border-[#1f1f1f] bg-black text-white focus:ring-0"
                                                    />
                                                    <span className={cn("text-[10px] font-bold uppercase tracking-tighter", (field as any)[opt.key] ? opt.color : "text-[#444]")}>
                                                        {opt.label}
                                                    </span>
                                                </label>
                                            ))}

                                            <button
                                                type="button"
                                                onClick={() => handleFieldChange(idx, 'hidden', !field.hidden)}
                                                className={cn(
                                                    "flex items-center gap-1 text-[10px] font-bold uppercase tracking-tighter",
                                                    field.hidden ? "text-purple-400" : "text-[#444]"
                                                )}
                                            >
                                                {field.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                {field.hidden ? 'Hidden' : 'Visible'}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Relations Tab */}
                    {activeTab === 'relations' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Relationships</h3>
                                <button
                                    type="button"
                                    onClick={handleAddRelationship}
                                    className="text-xs font-bold text-white bg-[#111] border border-[#1f1f1f] px-4 py-1.5 rounded-md hover:bg-[#161616] transition-all flex items-center gap-2"
                                >
                                    <Link2 className="w-3.5 h-3.5" /> Add Relation
                                </button>
                            </div>

                            {form.relationships.length === 0 ? (
                                <div className="py-12 border border-dashed border-[#1f1f1f] rounded-lg text-center text-[#444] text-sm">
                                    <Link2 className="w-6 h-6 mx-auto mb-3 opacity-30" />
                                    No relationships defined. Add one to link this resource to another.
                                </div>
                            ) : (
                                <div className="border border-[#1f1f1f] rounded-lg divide-y divide-[#1f1f1f] overflow-hidden">
                                    {form.relationships.map((rel, idx) => (
                                        <div key={idx} className="p-5 bg-black space-y-4">
                                            <div className="flex flex-col sm:flex-row gap-4">
                                                <div className="flex-1 space-y-1">
                                                    <label className="text-[10px] font-bold text-[#444] uppercase">Relation Name</label>
                                                    <input
                                                        value={rel.name}
                                                        onChange={e => handleRelChange(idx, 'name', e.target.value)}
                                                        placeholder="e.g. author"
                                                        className="w-full bg-transparent border-b border-[#1f1f1f] py-1 outline-none focus:border-white transition-all text-sm font-medium"
                                                    />
                                                </div>
                                                <div className="w-full sm:w-40 space-y-1">
                                                    <label className="text-[10px] font-bold text-[#444] uppercase">Type</label>
                                                    <select
                                                        value={rel.type}
                                                        onChange={e => handleRelChange(idx, 'type', e.target.value)}
                                                        className="w-full bg-black border border-[#1f1f1f] rounded px-2 py-1 text-[13px] outline-none h-[32px]"
                                                    >
                                                        <option value="oneToOne">One to One</option>
                                                        <option value="oneToMany">One to Many</option>
                                                        <option value="manyToMany">Many to Many</option>
                                                    </select>
                                                </div>
                                                <div className="flex-1 space-y-1">
                                                    <label className="text-[10px] font-bold text-[#444] uppercase">Target Resource</label>
                                                    <select
                                                        value={rel.targetResource}
                                                        onChange={e => handleRelChange(idx, 'targetResource', e.target.value)}
                                                        className="w-full bg-black border-b border-[#1f1f1f] py-1 outline-none focus:border-white transition-all text-sm font-medium h-[32px]"
                                                    >
                                                        <option value="">Select Resource...</option>
                                                        <optgroup label="System Models">
                                                            <option value="ProjectUser">User (Auth System)</option>
                                                        </optgroup>
                                                        {resources.length > 0 && (
                                                            <optgroup label="Custom Models">
                                                                {resources.filter(r => r.name !== form.name).map(r => (
                                                                    <option key={r._id} value={r.name}>{r.displayName}</option>
                                                                ))}
                                                            </optgroup>
                                                        )}
                                                    </select>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveRelationship(idx)}
                                                    className="pt-5 text-[#444] hover:text-red-500 transition-colors self-start"
                                                >
                                                    <Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="w-full sm:w-48 space-y-1">
                                                <label className="text-[10px] font-bold text-[#444] uppercase">Foreign Key</label>
                                                <input
                                                    value={rel.foreignKey}
                                                    onChange={e => handleRelChange(idx, 'foreignKey', e.target.value)}
                                                    placeholder={`${form.name}_id`}
                                                    className="w-full bg-transparent border-b border-[#1f1f1f] py-1 outline-none focus:border-white transition-all text-xs font-mono"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Policies Tab */}
                    {activeTab === 'policies' && (
                        <div className="space-y-6">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Access Policies</h3>

                            <div className="p-6 bg-[#050505] border border-[#1f1f1f] rounded-lg space-y-6">
                                <p className="text-xs text-[#666] font-medium">
                                    Configure which roles can perform CRUD operations on this resource. Leave empty to allow all roles.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    {(['canCreate', 'canRead', 'canUpdate', 'canDelete'] as const).map(perm => (
                                        <div key={perm} className="space-y-2">
                                            <label className="text-[10px] font-bold text-[#444] uppercase">{perm.replace('can', '')}</label>
                                            <input
                                                placeholder="admin, editor (comma-separated)"
                                                className="v-input w-full text-xs"
                                                value={form.permissions[perm]?.join(', ') || ''}
                                                onChange={e => {
                                                    const roles = e.target.value.split(',').map(r => r.trim()).filter(Boolean)
                                                    setForm(prev => ({
                                                        ...prev,
                                                        permissions: {
                                                            ...prev.permissions,
                                                            [perm]: roles
                                                        }
                                                    }))
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-8 border-t border-[#1f1f1f]">
                    <button
                        type="submit"
                        disabled={saving || form.fields.length === 0}
                        className="bg-white text-black w-full py-4 rounded-md font-bold text-sm hover:bg-[#eaeaea] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {saving ? 'Syncing Schema...' : <><Save className="w-4 h-4" /> Save Schema Changes</>}
                    </button>
                    <p className="text-center text-[10px] text-[#444] mt-4 font-medium uppercase tracking-widest">
                        Updates will be live instantly across all endpoints
                    </p>
                </div>
            </form>
        </div>
    )
}
