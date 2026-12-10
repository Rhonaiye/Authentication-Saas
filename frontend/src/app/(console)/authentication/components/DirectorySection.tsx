'use client'

import React from 'react'
import { Users, UserPlus, Search, RefreshCw, Loader2, Lock, Edit2, Trash2, CheckCircle2, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

interface DirectorySectionProps {
    users: any[]
    loading: boolean
    searchQuery: string
    setSearchQuery: (query: string) => void
    showAddSection: boolean
    setShowAddSection: (show: boolean) => void
    isEditing: boolean
    creating: boolean
    formData: any
    setFormData: (data: any) => void
    handleSaveUser: (e: React.FormEvent) => void
    cancelEdit: () => void
    startEdit: (user: any) => void
    handleDeleteUser: (userId: string) => void
    handleUnlockUser: (userId: string) => void
    fetchAppUsers: () => void
}

const DirectorySection = ({
    users,
    loading,
    searchQuery,
    setSearchQuery,
    showAddSection,
    setShowAddSection,
    isEditing,
    creating,
    formData,
    setFormData,
    handleSaveUser,
    cancelEdit,
    startEdit,
    handleDeleteUser,
    handleUnlockUser,
    fetchAppUsers
}: DirectorySectionProps) => {
    const filteredUsers = users.filter(u =>
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-4 sm:space-y-6">
            <AnimatePresence>
                {(showAddSection || isEditing) && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="v-card mb-4 sm:mb-6 border-gray-800 bg-gray-950/[0.02] p-4 sm:p-6 rounded-xl border">
                            <div className="flex items-center justify-between mb-4 sm:mb-6">
                                <h3 className="text-[13px] sm:text-sm font-bold flex items-center gap-2">
                                    <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" />
                                    {isEditing ? 'Modify Identity' : 'Provision New Identity'}
                                </h3>
                                <button
                                    onClick={() => { setShowAddSection(false); cancelEdit(); }}
                                    className="text-[9px] sm:text-[10px] font-bold text-gray-600 hover:text-white uppercase tracking-widest"
                                >
                                    Dismiss
                                </button>
                            </div>
                            <form onSubmit={handleSaveUser} className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
                                <div className="space-y-1 sm:space-y-1.5">
                                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="v-input w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm"
                                        placeholder="John Doe"
                                    />
                                </div>
                                <div className="space-y-1 sm:space-y-1.5">
                                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Email</label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="v-input w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm"
                                        placeholder="john@example.com"
                                    />
                                </div>
                                <div className="space-y-1 sm:space-y-1.5">
                                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">{isEditing ? 'New Password (Optional)' : 'Initial Password'}</label>
                                    <input
                                        type="password"
                                        required={!isEditing}
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        className="v-input w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm"
                                        placeholder="••••••••"
                                    />
                                </div>
                                <div className="space-y-1 sm:space-y-1.5">
                                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Role</label>
                                    <div className="flex gap-1 sm:gap-2">
                                        <select
                                            value={formData.role}
                                            onChange={e => setFormData({ ...formData, role: e.target.value })}
                                            className="v-input appearance-none bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm flex-1"
                                        >
                                            <option value="member">Member</option>
                                            <option value="editor">Editor</option>
                                            <option value="viewer">Viewer</option>
                                        </select>
                                        <button
                                            type="submit"
                                            disabled={creating}
                                            className="bg-white text-black px-4 sm:px-6 rounded flex items-center justify-center font-bold"
                                        >
                                            {creating ? <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" /> : <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                    <input
                        type="text"
                        placeholder="Search directory..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="v-input w-full bg-gray-950 border border-gray-800 rounded pl-8 sm:pl-10 h-9 sm:h-10 text-sm"
                    />
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        onClick={() => setShowAddSection(!showAddSection)}
                        className={cn(
                            "px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-[11px] font-black uppercase tracking-widest transition-all flex items-center gap-1 sm:gap-2",
                            showAddSection ? "bg-white text-black" : "bg-gray-900 text-white border border-gray-800 hover:border-gray-700"
                        )}
                    >
                        <UserPlus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        {showAddSection ? 'Close Form' : 'Provision User'}
                    </button>
                    <button
                        onClick={fetchAppUsers}
                        className="p-1.5 sm:p-2 border border-gray-800 rounded-lg text-gray-600 hover:text-white transition-colors"
                    >
                        <RefreshCw className={cn("w-3 h-3 sm:w-4 sm:h-4", loading && "animate-spin")} />
                    </button>
                </div>
            </div>

            <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-950 overflow-x-auto">
                <table className="w-full text-left min-w-[700px]">
                    <thead className="bg-gray-900 border-b border-gray-800">
                        <tr>
                            <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Identity</th>
                            <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Access Role</th>
                            <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Status</th>
                            <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Provisioned</th>
                            <th className="px-3 sm:px-6 py-3 sm:py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        <AnimatePresence mode="popLayout">
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-3 sm:px-6 py-12 sm:py-24 text-center">
                                        <div className="flex flex-col items-center opacity-20">
                                            <Users className="w-8 h-8 sm:w-10 sm:h-10 mb-3 sm:mb-4" />
                                            <p className="text-xs sm:text-sm font-medium">Directory is empty.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <motion.tr
                                        layout
                                        key={user._id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="hover:bg-white/[0.01] transition-colors group"
                                    >
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center gap-2 sm:gap-3">
                                                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 flex items-center justify-center font-black text-white text-[8px] sm:text-[10px]">
                                                    {user.name[0]}
                                                </div>
                                                <div>
                                                    <p className="text-[12px] sm:text-[13px] font-bold text-white leading-none">{user.name}</p>
                                                    <p className="text-[9px] sm:text-[10px] text-gray-600 mt-1 font-medium">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <span className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest bg-gray-900 px-1.5 sm:px-2 py-0.5 rounded border border-gray-800">
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <div className="flex items-center gap-1 sm:gap-2">
                                                {user.locked_until && new Date(user.locked_until) > new Date() ? (
                                                    <>
                                                        <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-red-500 animate-pulse" />
                                                        <span className="text-[8px] sm:text-[9px] font-bold text-red-500 uppercase tracking-widest">
                                                            Locked
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className={cn("w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full", user.is_verified ? "bg-green-500" : "bg-gray-800")} />
                                                        <span className="text-[8px] sm:text-[9px] font-bold text-gray-600 uppercase tracking-widest">
                                                            {user.is_verified ? 'Active' : 'Pending'}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4">
                                            <p className="text-[9px] sm:text-[10px] text-gray-600 font-medium font-mono">
                                                {new Date(user.createdAt).toLocaleDateString()}
                                            </p>
                                        </td>
                                        <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                                            <div className="flex items-center justify-end gap-0.5 sm:gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {user.locked_until && new Date(user.locked_until) > new Date() && (
                                                    <button
                                                        onClick={() => handleUnlockUser(user._id)}
                                                        className="p-1 sm:p-1.5 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all"
                                                        title="Unlock Account"
                                                    >
                                                        <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => startEdit(user)}
                                                    className="p-1 sm:p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded transition-all"
                                                >
                                                    <Edit2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteUser(user._id)}
                                                    className="p-1.5 sm:p-2 text-gray-800 hover:text-red-500 transition-all"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))
                            )}
                        </AnimatePresence>
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default DirectorySection
