'use client'

import React, { useState } from 'react'
import { Smartphone, AlertTriangle, RefreshCw, Loader2, CheckCircle2, XCircle, Zap, Fingerprint, Lock, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SessionsSecuritySectionProps {
    sessions: any[]
    loadingSessions: boolean
    fetchSessions: () => void
    handleRevokeSession: (id: string) => void
    handleRevokeAllSessions: () => void
    suspiciousActivity: any[]
    loadingActivity: boolean
    fetchSuspiciousActivity: () => void
    handleUnlockUser: (userId: string) => void
    activeProject: any
    securityPolicy: any
    onUpdatePolicy: (updates: any) => void
}

const SessionsSecuritySection = ({
    sessions,
    loadingSessions,
    fetchSessions,
    handleRevokeSession,
    handleRevokeAllSessions,
    suspiciousActivity,
    loadingActivity,
    fetchSuspiciousActivity,
    handleUnlockUser,
    activeProject,
    securityPolicy,
    onUpdatePolicy
}: SessionsSecuritySectionProps) => {
    const [securitySubTab, setSecuritySubTab] = useState<'devices' | 'alerts'>('devices')

    return (
        <div className="space-y-4 sm:space-y-6 max-w-4xl">
            {/* Sub-tab Navigation */}
            <div className="flex gap-2">
                <button
                    onClick={() => setSecuritySubTab('devices')}
                    className={cn(
                        "px-4 py-2 rounded-lg font-medium text-sm transition-all border",
                        securitySubTab === 'devices'
                            ? "bg-gray-900 text-white border-gray-800"
                            : "text-gray-500 hover:text-white border-transparent hover:bg-gray-900/50"
                    )}
                >
                    <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        Devices
                    </div>
                </button>
                <button
                    onClick={() => setSecuritySubTab('alerts')}
                    className={cn(
                        "px-4 py-2 rounded-lg font-medium text-sm transition-all border",
                        securitySubTab === 'alerts'
                            ? "bg-gray-900 text-white border-gray-800"
                            : "text-gray-500 hover:text-white border-transparent hover:bg-gray-900/50"
                    )}
                >
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Alerts
                    </div>
                </button>
            </div>

            {/* Devices Tab */}
            {securitySubTab === 'devices' && (
                <div className="space-y-4 sm:space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-[13px] sm:text-sm font-bold flex items-center gap-2">
                            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" />
                            Active Device Sessions
                        </h3>
                        <div className="flex items-center gap-2">
                            {sessions.length > 0 && (
                                <button
                                    onClick={handleRevokeAllSessions}
                                    className="px-3 py-1.5 border border-red-500/20 bg-red-500/5 text-red-500 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-500/10 transition-colors"
                                >
                                    Revoke All
                                </button>
                            )}
                            <button onClick={fetchSessions} className="p-1.5 sm:p-2 border border-gray-800 rounded-lg text-gray-600 hover:text-white transition-colors">
                                <RefreshCw className={cn("w-3 h-3 sm:w-4 sm:h-4", loadingSessions && "animate-spin")} />
                            </button>
                        </div>
                    </div>
                    {loadingSessions ? (
                        <div className="p-6 sm:p-10 flex justify-center"><Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-gray-600" /></div>
                    ) : sessions.length === 0 ? (
                        <div className="border border-gray-800 rounded-lg bg-gray-950 p-6 sm:p-10 flex flex-col items-center text-center">
                            <Smartphone className="w-6 h-6 sm:w-8 sm:h-8 text-gray-800 mb-3 sm:mb-4" />
                            <p className="text-gray-500 text-[12px] sm:text-[13px]">No active sessions yet.</p>
                        </div>
                    ) : (
                        <div className="grid gap-2 sm:gap-3">
                            {sessions.map((s: any) => (
                                <div key={s._id} className="border border-gray-800 rounded-lg bg-gray-950 p-3 sm:p-5 flex items-center justify-between group hover:border-gray-700 transition-colors">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center border bg-gray-900 border-gray-800">
                                            <Smartphone className="w-3 h-3 sm:w-4 sm:h-4 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="text-[12px] sm:text-[13px] font-bold text-white leading-none">{s.device_name || 'Unknown Device'}</p>
                                            <p className="text-[10px] sm:text-[11px] text-blue-500 font-bold mt-1 uppercase tracking-tighter">{s.user_email || '—'}</p>
                                            <p className="text-[9px] sm:text-[10px] text-gray-600 mt-0.5 font-mono">{s.ip || '—'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <button
                                            onClick={() => handleRevokeSession(s._id)}
                                            className="p-1.5 sm:p-2 text-gray-800 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                        >
                                            <XCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Alerts Tab */}
            {securitySubTab === 'alerts' && (
                <div className="space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                        <div className="v-card !p-4 sm:!p-5 border border-gray-800 rounded-xl">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                                <div className="p-1.5 sm:p-2 bg-gray-800/5 rounded-lg"><Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" /></div>
                                <div>
                                    <p className="text-[8px] sm:text-[9px] text-gray-600 font-bold uppercase tracking-widest">Password Policy</p>
                                    <p className="text-[12px] sm:text-sm font-bold text-white">Enforced</p>
                                </div>
                            </div>
                            <p className="text-[9px] sm:text-[10px] text-gray-500">Min {activeProject?.settings?.security?.password_policy?.min_length || 8} chars</p>
                        </div>
                        <div className="v-card !p-4 sm:!p-5 border border-gray-800 rounded-xl group relative">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                                <div className="p-1.5 sm:p-2 bg-gray-800/5 rounded-lg"><Fingerprint className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" /></div>
                                <div className="flex-1">
                                    <p className="text-[8px] sm:text-[9px] text-gray-600 font-bold uppercase tracking-widest">Account Lockout</p>
                                    <div className="flex items-center justify-between">
                                        <p className="text-[12px] sm:text-sm font-bold text-white">
                                            {securityPolicy?.lockout_policy?.max_failed_attempts > 0 ? 'Active' : 'Disabled'}
                                        </p>
                                        <input
                                            type="number"
                                            className="w-12 bg-black border border-gray-800 rounded px-2 py-0.5 text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                                            defaultValue={securityPolicy?.lockout_policy?.max_failed_attempts}
                                            onBlur={(e) => {
                                                const val = parseInt(e.target.value)
                                                if (!isNaN(val)) {
                                                    onUpdatePolicy({
                                                        lockout_policy: {
                                                            ...securityPolicy.lockout_policy,
                                                            max_failed_attempts: val
                                                        }
                                                    })
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                            <p className="text-[9px] sm:text-[10px] text-gray-500">Lock after {securityPolicy?.lockout_policy?.max_failed_attempts || 5} failed attempts</p>
                        </div>
                        <div className="v-card !p-4 sm:!p-5 border border-gray-800 rounded-xl">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                                <div className="p-1.5 sm:p-2 bg-gray-800/5 rounded-lg"><Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" /></div>
                                <div>
                                    <p className="text-[8px] sm:text-[9px] text-gray-600 font-bold uppercase tracking-widest">Alerts</p>
                                    <p className="text-[12px] sm:text-sm font-bold text-white">{suspiciousActivity.filter(a => !a.resolved).length}</p>
                                </div>
                            </div>
                            <p className="text-[9px] sm:text-[10px] text-gray-500">Unresolved events</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between">
                        <h3 className="text-[13px] sm:text-sm font-bold flex items-center gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500" />
                            Suspicious Activity Log
                        </h3>
                        <button onClick={fetchSuspiciousActivity} className="p-1.5 sm:p-2 border border-gray-800 rounded-lg text-gray-600 hover:text-white transition-colors">
                            <RefreshCw className={cn("w-3 h-3 sm:w-4 sm:h-4", loadingActivity && "animate-spin")} />
                        </button>
                    </div>
                    {loadingActivity ? (
                        <div className="p-6 sm:p-10 flex justify-center"><Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-gray-600" /></div>
                    ) : suspiciousActivity.length === 0 ? (
                        <div className="border border-gray-800 rounded-lg bg-gray-950 p-6 sm:p-10 flex flex-col items-center text-center">
                            <ShieldAlert className="w-6 h-6 sm:w-8 sm:h-8 text-gray-800 mb-3 sm:mb-4" />
                            <p className="text-green-600 text-[12px] sm:text-[13px] font-bold">All Clear</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {suspiciousActivity.map((a: any) => (
                                <div key={a._id} className="border border-gray-800 rounded-lg p-3 sm:p-4 bg-gray-950 flex items-start gap-3 sm:gap-4">
                                    <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 text-orange-500" />
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[11px] sm:text-[12px] font-bold text-white">{a.type.replace(/_/g, ' ')}</p>
                                            <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-1.5 sm:px-2 py-0.5 rounded bg-gray-900 border border-gray-800">{a.severity}</span>
                                        </div>
                                        <p className="text-[9px] sm:text-[10px] text-gray-500 mt-0.5 sm:mt-1">{a.device_name || 'Unknown'} • {a.ip || '—'}</p>
                                        {a.type === 'account_locked' && !a.resolved && (
                                            <button
                                                onClick={() => handleUnlockUser(a.user_id)}
                                                className="text-[9px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400 mt-2 flex items-center gap-1"
                                            >
                                                <Lock className="w-3 h-3" /> Unlock Account
                                            </button>
                                        )}
                                        {a.resolved && (
                                            <div className="text-[9px] font-black uppercase tracking-widest text-green-500 mt-2 flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" /> Access Restored
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default SessionsSecuritySection
