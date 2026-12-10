'use client'

import React, { useState, useEffect, lazy, Suspense } from 'react'
import {
    Database,
    Plus,
    LayoutTemplate,
    ChevronRight,
    Users,
    ShoppingCart,
    ListTodo,
    Ticket,
    CheckCircle2,
    ArrowRight,
    Search,
    Globe,
    Map,
    Waves,
    Orbit,
    Coins,
    Languages,
    Clock,
    Bitcoin,
    Share2,
    Monitor,
    Library,
    Terminal,
    Code2,
    Activity,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'


function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const templates = [
    { id: 'users', name: 'Users', icon: Users, desc: 'Identity & Profile Management', color: 'bg-blue-500', category: 'core' },
    { id: 'tasks', name: 'Tasks', icon: ListTodo, desc: 'Project & Workflow Management', color: 'bg-green-500', category: 'core' },
    { id: 'products', name: 'Products', icon: ShoppingCart, desc: 'E-commerce Catalog System', color: 'bg-orange-500', category: 'core' },
    { id: 'tickets', name: 'Support', icon: Ticket, desc: 'Customer Issue Tracking', color: 'bg-purple-500', category: 'core' },

    // Data Marketplace
    { id: 'countries', name: 'Countries', icon: Globe, desc: 'Global list with ISO & Dials', color: 'bg-emerald-500', category: 'marketplace' },
    { id: 'continents', name: 'Continents', icon: Map, desc: 'World continents & codes', color: 'bg-cyan-500', category: 'marketplace' },
    { id: 'oceans', name: 'Oceans', icon: Waves, desc: 'Major oceans & depth data', color: 'bg-blue-600', category: 'marketplace' },
    { id: 'planets', name: 'Planets', icon: Orbit, desc: 'Solar system & gravity data', color: 'bg-indigo-500', category: 'marketplace' },
    { id: 'currencies', name: 'Currencies', icon: Coins, desc: 'Global codes & symbols', color: 'bg-yellow-500', category: 'marketplace' },
    { id: 'languages', name: 'Languages', icon: Languages, desc: 'Major world lang ISO codes', color: 'bg-rose-500', category: 'marketplace' },
    { id: 'timezones', name: 'Timezones', icon: Clock, desc: 'Global zones & UTC offsets', color: 'bg-slate-500', category: 'marketplace' },
    { id: 'digital_assets', name: 'Digital Assets', icon: Bitcoin, desc: 'Crypto & Commodity data', color: 'bg-orange-600', category: 'marketplace' },
    { id: 'social_platforms', name: 'Social Platforms', icon: Share2, desc: 'Majors networks & years', color: 'bg-sky-500', category: 'marketplace' },
    { id: 'browsers', name: 'Web Browsers', icon: Monitor, desc: 'Engines & Developers data', color: 'bg-gray-500', category: 'marketplace' },
]

export default function ResourcesPage() {
    const { activeProject } = useProject()
    const [view, setView] = useState<'table' | 'templates'>('table')
    const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)

    const [resources, setResources] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [deploying, setDeploying] = useState(false)
    const [msg, setMsg] = useState({ type: '', text: '' })

    useEffect(() => {
        if (activeProject) {
            fetchResources()
        } else {
            setResources([])
        }
    }, [activeProject])

    const fetchResources = async () => {
        if (!activeProject) return
        try {
            setLoading(true)
            const res = await apiSvc.listResources(activeProject.id)
            setResources(res.data.data || [])
        } catch (error) {
            console.error('Failed to fetch resources:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleDeploy = async () => {
        if (!activeProject || !selectedTemplate) return
        setDeploying(true)
        setMsg({ type: '', text: '' })
        try {
            await apiSvc.deployTemplate(activeProject.id, selectedTemplate)
            setMsg({ type: 'success', text: `Template ${selectedTemplate} deployed successfully!` })
            await fetchResources()
            setSelectedTemplate(null)
            setView('table')
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to deploy template' })
        } finally {
            setDeploying(false)
        }
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <Database className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">No Active Project</h2>
                <p className="text-[#666] max-w-sm mx-auto mb-8 text-sm">You must select an active project in the Dashboard terminal before managing resources.</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Resources</h2>
                    <div className="flex items-center gap-3 mt-1.5">
                        <p className="text-[#666] text-sm">
                            Models for <span className="text-white font-medium">{activeProject.name}</span>
                        </p>
                        <div className="w-[1px] h-3 bg-[#1f1f1f]" />
                        <Link href="/explorer" className="text-blue-500 hover:text-blue-400 text-sm font-medium flex items-center gap-1.5 transition-colors">
                            <Terminal className="w-3.5 h-3.5" />
                            API Explorer
                        </Link>
                    </div>
                </div>
                <div className="flex bg-[#0a0a0a]/90 backdrop-blur-md border border-[#1f1f1f] p-1 rounded-md">
                    <button
                        onClick={() => setView('table')}
                        className={cn(
                            "px-5 py-1.5 rounded text-[13px] font-medium transition-all text-center",
                            view === 'table' ? "bg-[#111] text-white" : "text-[#444] hover:text-[#666]"
                        )}
                    >
                        Models
                    </button>
                    <button
                        onClick={() => setView('templates')}
                        className={cn(
                            "px-5 py-1.5 rounded text-[13px] font-medium transition-all text-center",
                            view === 'templates' ? "bg-[#111] text-white" : "text-[#444] hover:text-[#666]"
                        )}
                    >
                        Templates
                    </button>
                </div>
            </header>

            {msg.text && (
                <div className={cn("p-4 rounded-md text-sm font-medium border", msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500")}>
                    {msg.text}
                </div>
            )}

            <AnimatePresence mode="wait">
                {view === 'table' ? (
                    <motion.div
                        key="table"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-6"
                    >
                        {loading ? (
                            <div className="text-[#444] text-sm py-10 font-medium">Fetching resources...</div>
                        ) : resources.length === 0 ? (
                            <div className="border border-[#1f1f1f] p-8 rounded-lg flex flex-col md:flex-row items-center justify-between gap-6 bg-[#050505]">
                                <div className="flex items-center gap-6 text-center md:text-left">
                                    <div className="w-12 h-12 rounded border border-[#1f1f1f] bg-black flex items-center justify-center shrink-0">
                                        <Database className="w-6 h-6 text-[#333]" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold">No Custom Models</h3>
                                        <p className="text-[#666] text-sm mt-1">Initialize your first resource schema to start accepting API calls.</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setView('templates')}
                                        className="bg-[#111] text-white border border-[#1f1f1f] px-4 py-2 rounded-md text-sm font-semibold hover:bg-[#161616] transition-all"
                                    >
                                        Browse Templates
                                    </button>
                                    <Link
                                        href="/resources/new"
                                        className="bg-white text-black px-4 py-2 rounded-md text-sm font-semibold hover:bg-[#eaeaea] transition-all"
                                    >
                                        Custom Model
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    <Link
                                        href="/resources/new"
                                        className="border border-dashed border-[#1f1f1f] rounded-xl flex items-center gap-4 p-6 hover:bg-[#050505] transition-all group"
                                    >
                                        <div className="w-10 h-10 rounded-lg border border-[#1f1f1f] flex items-center justify-center group-hover:border-[#333] transition-colors">
                                            <Plus className="w-5 h-5 text-[#333] group-hover:text-[#666]" />
                                        </div>
                                        <span className="text-sm font-bold text-[#444] group-hover:text-[#666]">New Model</span>
                                    </Link>

                                    {resources.map((resource) => (
                                        <Link href={`/resources/${resource._id}`} key={resource._id} className="group flex flex-col justify-between p-6 bg-[#050505] border border-[#1f1f1f] rounded-xl hover:border-[#333] transition-all">
                                            <div>
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="p-2 bg-black border border-[#1f1f1f] rounded-lg">
                                                        <Database className="w-4 h-4 text-[#444]" />
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {resource.rowLevelSecurity?.enabled && <Shield className="w-3 h-3 text-blue-500/50" />}
                                                        <div className="w-1.5 h-1.5 bg-green-500/50 rounded-full" />
                                                    </div>
                                                </div>
                                                <h4 className="text-[15px] font-bold text-white mb-1">{resource.displayName}</h4>
                                                <code className="text-[10px] font-mono text-[#444]">/{resource.name}</code>
                                            </div>

                                            <div className="flex items-center justify-between mt-8 pt-4 border-t border-[#111] text-[10px] font-bold text-[#333] uppercase tracking-widest">
                                                <span>{resource.fields?.length || 0} Fields</span>
                                                <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </>
                        )}
                    </motion.div>
                ) : (
                    <motion.div
                        key="templates"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-12 pb-20"
                    >
                        {/* Core Templates */}
                        <section>
                            <div className="flex items-center gap-2 mb-6">
                                <LayoutTemplate className="w-5 h-5 text-blue-500" />
                                <h3 className="text-sm font-bold uppercase tracking-widest text-[#444]">Core Schemas</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {templates.filter(t => t.category === 'core').map((tpl) => (
                                    <div
                                        key={tpl.id}
                                        onClick={() => setSelectedTemplate(tpl.id)}
                                        className={cn(
                                            "v-card !p-5 cursor-pointer relative flex flex-col justify-between h-44 group transition-all",
                                            selectedTemplate === tpl.id ? "border-white bg-[#050505] ring-1 ring-white/20" : "bg-black hover:border-[#333]"
                                        )}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-4">
                                                <div className={cn("p-2 rounded border border-[#1f1f1f] bg-black group-hover:scale-110 transition-transform")}>
                                                    <tpl.icon className="w-5 h-5 text-white" />
                                                </div>
                                                {selectedTemplate === tpl.id && (
                                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                                )}
                                            </div>
                                            <h4 className="text-[15px] font-bold text-white mb-1">{tpl.name}</h4>
                                            <p className="text-[11px] text-[#666] line-clamp-2 leading-relaxed">{tpl.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Data Marketplace */}
                        <section>
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2">
                                    <Library className="w-5 h-5 text-emerald-500" />
                                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#444]">Data Marketplace</h3>
                                </div>
                                <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-[10px] font-bold text-emerald-500 uppercase tracking-widest animate-pulse">
                                    Includes Seed Data
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {templates.filter(t => t.category === 'marketplace').map((tpl) => (
                                    <div
                                        key={tpl.id}
                                        onClick={() => setSelectedTemplate(tpl.id)}
                                        className={cn(
                                            "v-card !p-5 cursor-pointer relative flex flex-col justify-between h-48 group transition-all",
                                            selectedTemplate === tpl.id ? "border-emerald-500/50 bg-[#050505] ring-1 ring-emerald-500/20" : "bg-black hover:border-[#1f1f1f]"
                                        )}
                                    >
                                        <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                            <tpl.icon className="w-12 h-12 text-white" />
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-4">
                                                <div className={cn("p-2 rounded border border-[#1f1f1f] bg-black")}>
                                                    <tpl.icon className="w-5 h-5 text-white" />
                                                </div>
                                                {selectedTemplate === tpl.id && (
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                )}
                                            </div>
                                            <h4 className="text-[15px] font-bold text-white mb-1">{tpl.name}</h4>
                                            <p className="text-[11px] text-[#666] leading-relaxed mb-4">{tpl.desc}</p>
                                        </div>
                                        <div className="flex items-center justify-between pt-3 border-t border-[#111]">
                                            <span className="text-[9px] font-bold text-[#333] uppercase tracking-widest">Marketplace Pack</span>
                                            <ArrowRight className="w-3.5 h-3.5 text-[#222] group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </motion.div>
                )}
            </AnimatePresence>

            {selectedTemplate && view === 'templates' && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-6 z-50">
                    <div className="bg-white p-4 px-6 rounded-lg text-black flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
                        <div className="flex-1">
                            <h4 className="font-bold text-sm">Deploy {selectedTemplate}?</h4>
                            <p className="text-[11px] font-medium opacity-60">This will add the schema to {activeProject?.name}.</p>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setSelectedTemplate(null)} className="text-black text-xs font-bold px-3 py-1 hover:underline">Cancel</button>
                            <button
                                onClick={handleDeploy}
                                disabled={deploying}
                                className="bg-black text-white px-6 py-2 rounded font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
                            >
                                {deploying ? 'Deploying...' : 'Confirm Deploy'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
