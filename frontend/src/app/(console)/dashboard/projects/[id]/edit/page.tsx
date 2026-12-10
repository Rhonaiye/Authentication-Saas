'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
    RiSettings4Line,
    RiDatabase2Line,
    RiArrowLeftLine,
    RiDeleteBinLine
} from 'react-icons/ri'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function EditProject() {
    const router = useRouter()
    const params = useParams()
    const projectId = params.id as string
    const { projects, refreshProjects, setActiveProject, activeProject } = useProject()

    const [editProject, setEditProject] = useState({
        name: '',
        description: '',
    })
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const [showConfirmDelete, setShowConfirmDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        const project = projects.find(p => p.id === projectId)
        if (project) {
            setEditProject({
                name: project.name,
                description: project.description || '',
            })
        }
    }, [projects, projectId])

    const handleUpdateProject = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError('')
        try {
            await apiSvc.updateProject(projectId, editProject)
            await refreshProjects()
            router.push('/dashboard')
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update project')
            setSaving(false)
        }
    }

    const handleDeleteProject = () => {
        setShowConfirmDelete(true)
    }

    const performDelete = async () => {
        setDeleting(true)
        setError('')
        setShowConfirmDelete(false)
        try {
            await apiSvc.deleteProject(projectId)
            await refreshProjects()
            if (activeProject?.id === projectId) {
                setActiveProject(null)
            }
            router.push('/dashboard')
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to delete project')
            setDeleting(false)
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

            <header className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-display font-black uppercase tracking-tight flex items-center gap-3">
                        <RiSettings4Line className="w-6 h-6 text-primary" />
                        Project Settings
                    </h2>
                    <p className="text-white/40 text-xs font-mono uppercase tracking-widest mt-2">
                        Update configuration or delete this project
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleDeleteProject}
                    disabled={deleting}
                    className="px-6 py-2 rounded-xl text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors border border-red-500/20 disabled:opacity-50"
                >
                    <RiDeleteBinLine className="w-4 h-4" />
                    {deleting ? 'Deleting...' : 'Delete Project'}
                </button>
            </header>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass p-8 rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden"
            >
                <form onSubmit={handleUpdateProject} className="relative z-10 space-y-8">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-xs font-mono font-bold">
                            {error}
                        </div>
                    )}

                    <div className="space-y-6">
                        <h3 className="text-sm font-display font-bold uppercase tracking-widest text-primary border-b border-white/5 pb-4">
                            General Settings
                        </h3>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-mono text-white/60 uppercase tracking-widest">Project Name</label>
                                <input
                                    required
                                    value={editProject.name}
                                    onChange={e => setEditProject({ ...editProject, name: e.target.value })}
                                    placeholder="e.g. Production Cluster Alpha"
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium placeholder:text-white/20"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-mono text-white/60 uppercase tracking-widest">Description (Optional)</label>
                                <textarea
                                    value={editProject.description}
                                    onChange={e => setEditProject({ ...editProject, description: e.target.value })}
                                    placeholder="Brief explanation of this node's purpose..."
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium min-h-[120px] resize-none placeholder:text-white/20"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-8 border-t border-white/5">
                        <button
                            type="submit"
                            disabled={saving}
                            className="button-primary w-full py-5 rounded-2xl font-mono font-bold uppercase tracking-[0.2em] text-sm text-black shadow-lg disabled:opacity-50 hover:shadow-[0_0_30px_rgba(var(--color-primary),0.3)] transition-all"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>

                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10 -translate-y-1/2 translate-x-1/2" />
            </motion.div>

            <ConfirmationToast
                show={showConfirmDelete}
                title="Delete Project"
                message="Are you sure you want to permanently delete this project? All associated databases, logs, and configurations will be removed forever."
                onConfirm={performDelete}
                onCancel={() => setShowConfirmDelete(false)}
                confirmText="Delete Project"
                isLoading={deleting}
            />
        </div>
    )
}
