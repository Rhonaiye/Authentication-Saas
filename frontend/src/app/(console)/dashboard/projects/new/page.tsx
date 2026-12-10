'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    RiFolderAddLine,
    RiDatabase2Line,
    RiArrowLeftLine
} from 'react-icons/ri'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function NewProject() {
    const router = useRouter()
    const { refreshProjects } = useProject()

    const [newProject, setNewProject] = useState({
        name: '',
        description: '',
        database_mode: 'external',
        external_uri: ''
    })
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreating(true)
        setCreateError('')
        try {
            await apiSvc.createProject(newProject)
            await refreshProjects()
            router.push('/dashboard')
        } catch (err: any) {
            setCreateError(err.response?.data?.error || 'Failed to create project')
            setCreating(false)
        }
    }

    return (
        <div className="w-full space-y-8 font-sans pb-20">
            <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors font-mono text-xs uppercase tracking-widest"
            >
                <RiArrowLeftLine className="w-4 h-4" />
                Back to Dashboard
            </Link>

            <header>
                <h2 className="text-2xl font-display font-black uppercase tracking-tight flex items-center gap-3">
                    <RiFolderAddLine className="w-6 h-6 text-primary" />
                    Create New Project
                </h2>
                <p className="text-white/40 text-xs font-mono uppercase tracking-widest mt-2">
                    Deploy a complete environment with an isolated database and resources
                </p>
            </header>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass p-8 rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden"
            >
                <form onSubmit={handleCreateProject} className="relative z-10 space-y-8">
                    {createError && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-xs font-mono font-bold">
                            {createError}
                        </div>
                    )}

                    <div className="space-y-6">
                        <h3 className="text-sm font-display font-bold uppercase tracking-widest text-primary border-b border-white/5 pb-4">
                            1. General configuration
                        </h3>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-mono text-white/60 uppercase tracking-widest">Project Name</label>
                                <input
                                    required
                                    value={newProject.name}
                                    onChange={e => setNewProject({ ...newProject, name: e.target.value })}
                                    placeholder="e.g. Production Cluster Alpha"
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium placeholder:text-white/20"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-mono text-white/60 uppercase tracking-widest">Description (Optional)</label>
                                <textarea
                                    value={newProject.description}
                                    onChange={e => setNewProject({ ...newProject, description: e.target.value })}
                                    placeholder="Brief explanation of this node's purpose..."
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium min-h-[120px] resize-none placeholder:text-white/20"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-sm font-display font-bold uppercase tracking-widest text-primary border-b border-white/5 pb-4">
                            2. Database Architecture
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className={cn(
                                "cursor-pointer p-6 rounded-2xl border transition-all text-left relative overflow-hidden group",
                                newProject.database_mode === 'managed'
                                    ? "border-primary bg-primary/5 shadow-[inset_0_0_20px_rgba(var(--color-primary),0.1)]"
                                    : "border-white/10 bg-black/20 hover:bg-white/5"
                            )}>
                                <input
                                    type="radio"
                                    name="dbMode"
                                    value="managed"
                                    className="hidden"
                                    checked={newProject.database_mode === 'managed'}
                                    onChange={e => setNewProject({ ...newProject, database_mode: e.target.value, external_uri: '' })}
                                />

                                <div className="flex items-center gap-3 mb-2">
                                    <div className={cn(
                                        "p-2 rounded-lg",
                                        newProject.database_mode === 'managed' ? "bg-primary/20 text-primary" : "bg-white/5 text-white/40 group-hover:text-white/80"
                                    )}>
                                        <RiDatabase2Line className="w-5 h-5" />
                                    </div>
                                    <span className="font-display font-black text-sm uppercase tracking-widest text-white">Managed</span>
                                </div>
                                <span className="text-xs text-white/40 font-mono leading-relaxed block mt-3">
                                    CloudSpak native isolated database. Fully managed, automatic backups, seamless scaling.
                                </span>
                            </label>

                            <label className={cn(
                                "cursor-pointer p-6 rounded-2xl border transition-all text-left relative overflow-hidden group",
                                newProject.database_mode === 'external'
                                    ? "border-primary bg-primary/5 shadow-[inset_0_0_20px_rgba(var(--color-primary),0.1)]"
                                    : "border-white/10 bg-black/20 hover:bg-white/5"
                            )}>
                                <input
                                    type="radio"
                                    name="dbMode"
                                    value="external"
                                    className="hidden"
                                    checked={newProject.database_mode === 'external'}
                                    onChange={e => setNewProject({ ...newProject, database_mode: e.target.value })}
                                />
                                <div className="flex items-center gap-3 mb-2">
                                    <div className={cn(
                                        "p-2 rounded-lg",
                                        newProject.database_mode === 'external' ? "bg-primary/20 text-primary" : "bg-white/5 text-white/40 group-hover:text-white/80"
                                    )}>
                                        <RiDatabase2Line className="w-5 h-5" />
                                    </div>
                                    <span className="font-display font-black text-sm uppercase tracking-widest text-white">External URI</span>
                                </div>
                                <span className="text-xs text-white/40 font-mono leading-relaxed block mt-3">
                                    Bring your own MongoDB Atlas or hosted database cluster. We connect directly to your external URI. Recommended for most projects.
                                </span>
                            </label>
                        </div>

                        {newProject.database_mode === 'external' && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="space-y-2 overflow-hidden bg-white/5 p-6 rounded-2xl border border-white/5"
                            >
                                <label className="text-xs font-mono text-white/60 uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                                    Secure External Connection URI
                                </label>
                                <input
                                    required
                                    type="password"
                                    value={newProject.external_uri}
                                    onChange={e => setNewProject({ ...newProject, external_uri: e.target.value })}
                                    placeholder="mongodb+srv://username:password@cluster.mongodb.net/..."
                                    className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-mono placeholder:text-white/20 text-green-400"
                                />
                                <p className="text-[10px] text-white/40 font-mono mt-2">
                                    * Credentials are encrypted at rest using AES-256 and only decrypted in memory during runtime.
                                </p>
                            </motion.div>
                        )}
                    </div>

                    <div className="pt-8 border-t border-white/5">
                        <button
                            type="submit"
                            disabled={creating}
                            className="button-primary w-full py-5 rounded-2xl font-mono font-bold uppercase tracking-[0.2em] text-sm text-black shadow-lg disabled:opacity-50 hover:shadow-[0_0_30px_rgba(var(--color-primary),0.3)] transition-all"
                        >
                            {creating ? 'Creating Project...' : 'Create Project'}
                        </button>
                    </div>
                </form>

                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10 -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none -z-10 translate-y-1/2 -translate-x-1/2" />
            </motion.div>
        </div>
    )
}
