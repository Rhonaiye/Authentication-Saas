'use client'

import React, { useState, useEffect } from 'react'
import {
    RiUser3Line,
    RiLockPasswordLine,
    RiHistoryLine,
    RiSave2Line,
    RiShieldCheckLine
} from 'react-icons/ri'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { apiSvc } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const tabs = [
    { id: 'profile', name: 'Profile', icon: RiUser3Line },
    { id: 'auth', name: 'Authentication', icon: RiLockPasswordLine },
    { id: 'logs', name: 'Activity Logs', icon: RiHistoryLine },
]

export default function SettingsPage() {
    const { user, checkAuth } = useAuth()
    const [activeTab, setActiveTab] = useState('profile')

    // Profile State
    const [profileData, setProfileData] = useState({ name: '' })
    const [profileMsg, setProfileMsg] = useState({ type: '', text: '' })

    // Auth State
    const [authData, setAuthData] = useState({ currentPassword: '', newPassword: '' })
    const [authMsg, setAuthMsg] = useState({ type: '', text: '' })

    // Logs State
    const [logs, setLogs] = useState<any[]>([])
    const [logsLoading, setLogsLoading] = useState(false)

    useEffect(() => {
        if (user) {
            setProfileData({ name: user.name || '' })
        }
    }, [user])

    useEffect(() => {
        if (activeTab === 'logs') {
            fetchLogs()
        }
    }, [activeTab])

    const fetchLogs = async () => {
        try {
            setLogsLoading(true)
            const res = await apiSvc.getLogs()
            setLogs(res.data.logs || [])
        } catch (error) {
            console.error('Failed to fetch logs:', error)
        } finally {
            setLogsLoading(false)
        }
    }

    const handleProfileSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setProfileMsg({ type: '', text: '' })
        try {
            const res = await apiSvc.updateProfile(profileData)
            setProfileMsg({ type: 'success', text: 'Profile updated successfully.' })
            if (res.data?.user) {
                localStorage.setItem('user', JSON.stringify(res.data.user))
            }
            checkAuth() // Refresh user data
        } catch (err: any) {
            setProfileMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update profile.' })
        }
    }

    const handleAuthSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setAuthMsg({ type: '', text: '' })
        try {
            await apiSvc.changePassword(authData)
            setAuthMsg({ type: 'success', text: 'Password changed successfully.' })
            setAuthData({ currentPassword: '', newPassword: '' })
        } catch (err: any) {
            setAuthMsg({ type: 'error', text: err.response?.data?.error || 'Failed to change password.' })
        }
    }

    return (
        <div className="space-y-8 max-w-5xl">
            <header>
                <h2 className="text-3xl font-display font-black tracking-tight uppercase">Settings</h2>
                <p className="text-white/40 mt-1 font-mono text-xs uppercase tracking-widest">Platform Account Configuration</p>
            </header>

            <div className="flex border-b border-white/5 gap-6">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            "pb-4 px-2 font-mono text-xs uppercase tracking-widest flex items-center gap-2 transition-colors relative",
                            activeTab === tab.id ? "text-primary font-bold" : "text-white/40 hover:text-white"
                        )}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.name}
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="settings-tab"
                                className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-primary rounded-full shadow-[0_0_10px_rgba(0,242,255,0.5)]"
                            />
                        )}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'profile' && (
                        <div className="glass p-8 rounded-[2rem]">
                            <h3 className="text-xl font-bold mb-6">Profile Details</h3>
                            {profileMsg.text && (
                                <div className={cn("p-4 rounded-xl mb-6 text-sm font-bold", profileMsg.type === 'error' ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-500")}>
                                    {profileMsg.text}
                                </div>
                            )}
                            <form onSubmit={handleProfileSubmit} className="space-y-6 max-w-md">
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-white/40 uppercase">Email Address (Read-only)</label>
                                    <input
                                        type="email"
                                        disabled
                                        value={user?.email || ''}
                                        className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-white/50 cursor-not-allowed"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-white/40 uppercase">Full Name</label>
                                    <input
                                        type="text"
                                        value={profileData.name}
                                        onChange={e => setProfileData({ ...profileData, name: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary transition-colors"
                                    />
                                </div>

                                <button type="submit" className="button-primary px-6 py-3 rounded-xl font-bold flex items-center gap-2">
                                    <RiSave2Line className="w-5 h-5" />
                                    Save Changes
                                </button>
                            </form>
                        </div>
                    )}

                    {activeTab === 'auth' && (
                        <div className="glass p-8 rounded-[2rem]">
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
                                <RiShieldCheckLine className="w-6 h-6 text-primary" />
                                Security Settings
                            </h3>
                            {authMsg.text && (
                                <div className={cn("p-4 rounded-xl mb-6 text-sm font-bold", authMsg.type === 'error' ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-500")}>
                                    {authMsg.text}
                                </div>
                            )}
                            <form onSubmit={handleAuthSubmit} className="space-y-6 max-w-md">
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-white/40 uppercase">Current Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={authData.currentPassword}
                                        onChange={e => setAuthData({ ...authData, currentPassword: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary transition-colors"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-white/40 uppercase">New Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={8}
                                        value={authData.newPassword}
                                        onChange={e => setAuthData({ ...authData, newPassword: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary transition-colors"
                                    />
                                </div>
                                <button type="submit" className="button-primary px-6 py-3 rounded-xl font-bold flex items-center gap-2">
                                    Update Password
                                </button>
                            </form>
                        </div>
                    )}

                    {activeTab === 'logs' && (
                        <div className="glass p-8 rounded-[2rem]">
                            <h3 className="text-xl font-bold mb-6">Security Event Timeline</h3>
                            {logsLoading ? (
                                <div className="text-white/40 animate-pulse font-mono text-sm">Fetching logs...</div>
                            ) : logs.length === 0 ? (
                                <div className="text-white/40 font-mono text-sm">No recent activity found.</div>
                            ) : (
                                <div className="space-y-4">
                                    {logs.map((log: any, i) => (
                                        <div key={i} className="flex gap-4 p-4 rounded-xl bg-white/5 border border-white/5 justify-between items-center">
                                            <div>
                                                <p className="font-bold text-sm text-white uppercase tracking-widest">{log.action}</p>
                                                <p className="text-xs text-white/40 font-mono mt-1">Resource: {log.resource}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-white/40 font-mono">{new Date(log.timestamp).toLocaleString()}</p>
                                                {log.ip && <p className="text-[10px] text-white/20 font-mono mt-1">IP: {log.ip}</p>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
