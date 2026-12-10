'use client'

import React, { useState, useEffect } from 'react'
import {
    Users,
    Shield,
    Trash2,
    Database,
    Loader2,
    Mail,
    UserPlus,
    Clock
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

export default function CollaboratorsPage() {
    const { activeProject } = useProject()

    // State
    const [members, setMembers] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
    const [removingMemberId, setRemovingMemberId] = useState<string | null>(null)
    const [isRemoving, setIsRemoving] = useState(false)

    // Invite State
    const [inviteEmail, setInviteEmail] = useState('')
    const [inviteRole, setInviteRole] = useState('member')
    const [inviting, setInviting] = useState(false)

    useEffect(() => {
        if (activeProject) {
            fetchMembers()
        } else {
            setMembers([])
        }
    }, [activeProject])

    const fetchMembers = async () => {
        if (!activeProject) return
        try {
            setLoading(true)
            const res = await apiSvc.listProjectUsers(activeProject.id)
            setMembers(res.data.members || [])
        } catch (error) {
            console.error('Failed to fetch project members:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeProject) return
        setInviting(true)
        setMsg({ type: '', text: '' })
        try {
            await apiSvc.inviteProjectUser(activeProject.id, { email: inviteEmail, role: inviteRole })
            setMsg({ type: 'success', text: `Invitation sent to ${inviteEmail}!` })
            setInviteEmail('')
            await fetchMembers()
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to invite user' })
        } finally {
            setInviting(false)
        }
    }

    const handleRemove = (memberId: string) => {
        setRemovingMemberId(memberId)
        setShowRemoveConfirm(true)
    }

    const performRemove = async () => {
        if (!activeProject || !removingMemberId) return
        try {
            setIsRemoving(true)
            await apiSvc.removeProjectUser(activeProject.id, removingMemberId)
            setMsg({ type: 'success', text: 'Collaborator removed successfully' })
            setShowRemoveConfirm(false)
            await fetchMembers()
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to remove user' })
        } finally {
            setIsRemoving(false)
            setRemovingMemberId(null)
        }
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <Database className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">No Active Project</h2>
                <p className="text-[#666] max-w-sm mx-auto text-sm">Please select a project to manage its team members.</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20">
            <header>
                <h2 className="text-2xl font-bold tracking-tight">Project Collaborators</h2>
                <p className="text-[#666] text-sm mt-1">
                    Manage team access and permissions for <span className="text-white font-medium">{activeProject.name}</span>.
                </p>
            </header>

            {msg.text && (
                <div className={cn("p-4 rounded-md text-sm font-medium border", msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500")}>
                    {msg.text}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Invite Section */}
                <div className="lg:col-span-1">
                    <div className="v-card">
                        <h3 className="text-sm font-bold mb-6 flex items-center gap-2">
                            <UserPlus className="w-4 h-4" />
                            Invite Collaborator
                        </h3>
                        <form onSubmit={handleInvite} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={inviteEmail}
                                    onChange={e => setInviteEmail(e.target.value)}
                                    placeholder="colleague@example.com"
                                    className="v-input"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Role Access</label>
                                <select
                                    value={inviteRole}
                                    onChange={e => setInviteRole(e.target.value)}
                                    className="v-input bg-black appearance-none"
                                >
                                    <option value="admin">Admin (Full Control)</option>
                                    <option value="member">Member (Read/Write)</option>
                                    <option value="viewer">Viewer (Read Only)</option>
                                </select>
                            </div>
                            <button
                                type="submit"
                                disabled={inviting}
                                className="button-primary w-full py-2.5 flex justify-center items-center gap-2 mt-2"
                            >
                                {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Invite'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* List Section */}
                <div className="lg:col-span-2">
                    <div className="border border-[#1f1f1f] rounded-lg overflow-hidden bg-[#050505]">
                        <div className="px-6 py-4 border-b border-[#1f1f1f] bg-[#0a0a0a]">
                            <h3 className="text-sm font-bold flex items-center gap-2">
                                <Users className="w-4 h-4 text-[#666]" />
                                Active Team
                            </h3>
                        </div>

                        {loading ? (
                            <div className="p-12 flex flex-col items-center gap-3">
                                <Loader2 className="w-6 h-6 animate-spin text-[#333]" />
                                <span className="text-xs font-medium text-[#444]">Loading members...</span>
                            </div>
                        ) : members.length === 0 ? (
                            <div className="p-20 text-center">
                                <Shield className="w-10 h-10 text-[#1a1a1a] mx-auto mb-4" />
                                <p className="text-[#444] text-sm">No external collaborators yet.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[#1f1f1f]">
                                {members.map((member: any) => (
                                    <div key={member._id} className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.01] transition-colors group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-[#111] border border-[#222] flex items-center justify-center font-bold text-[#444] text-sm group-hover:border-[#333] transition-colors">
                                                {(member.platform_user_id?.name?.[0] || 'P')}
                                            </div>
                                            <div>
                                                <p className="font-bold text-sm text-white">{member.platform_user_id?.name || 'Pending Invite'}</p>
                                                <div className="flex items-center gap-3 mt-1">
                                                    <span className="text-[11px] text-[#444] font-medium flex items-center gap-1">
                                                        <Mail className="w-3 h-3" />
                                                        {member.platform_user_id?.email || 'Invitation sent'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-8">
                                            <div className="text-right">
                                                <span className={cn(
                                                    "text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-widest",
                                                    member.role === 'admin' ? 'bg-white/5 text-white border-white/10' : 'bg-transparent text-[#666] border-[#1f1f1f]'
                                                )}>
                                                    {member.role}
                                                </span>
                                                <div className="flex items-center justify-end gap-1.5 mt-1.5 opacity-40">
                                                    <Clock className="w-2.5 h-2.5" />
                                                    <span className="text-[10px] font-medium">Joined {new Date(member.createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleRemove(member._id)}
                                                className="p-2 text-[#222] hover:text-red-500 hover:bg-red-500/5 rounded transition-all"
                                                title="Remove Collaborator"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmationToast
                show={showRemoveConfirm}
                title="Remove Collaborator"
                message="Are you sure you want to remove this person from the project? They will lose all access to its resources immediately."
                onConfirm={performRemove}
                onCancel={() => {
                    setShowRemoveConfirm(false)
                    setRemovingMemberId(null)
                }}
                confirmText="Remove"
                isLoading={isRemoving}
            />
        </div>
    )
}
