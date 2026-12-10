'use client'

import React, { useState, useEffect } from 'react'
import { Info, Key, RotateCcw, Check, Copy, Save, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ConfigSectionProps {
    activeProject: any
    isRotatingSecret: boolean
    setShowRotateConfirm: (show: boolean) => void
    copyToClipboard: (text: string) => void
    copied: boolean
    securityPolicy: any
    onUpdatePolicy: (updates: any) => Promise<void>
    loading?: boolean
}

const ConfigSection = ({
    activeProject,
    isRotatingSecret,
    setShowRotateConfirm,
    copyToClipboard,
    copied,
    securityPolicy,
    onUpdatePolicy,
    loading
}: ConfigSectionProps) => {
    const [policyDraft, setPolicyDraft] = useState(securityPolicy)
    const [hasChanges, setHasChanges] = useState(false)

    useEffect(() => {
        setPolicyDraft(securityPolicy)
        setHasChanges(false)
    }, [securityPolicy])

    const handleChange = (path: string, value: any) => {
        const newDraft = { ...policyDraft }
        if (path.includes('.')) {
            const [parent, child] = path.split('.')
            newDraft[parent] = { ...newDraft[parent], [child]: value }
        } else {
            newDraft[path] = value
        }
        setPolicyDraft(newDraft)
        setHasChanges(true)
    }

    const handleSave = () => {
        onUpdatePolicy(policyDraft)
    }

    const formatMinutes = (m: number) => {
        if (!m) return '—'
        const days = Math.floor(m / 1440)
        const hours = Math.floor((m % 1440) / 60)
        const mins = m % 60

        const parts = []
        if (days > 0) parts.push(`${days}d`)
        if (hours > 0) parts.push(`${hours}h`)
        if (mins > 0 && days === 0) parts.push(`${mins}m`)

        return parts.length > 0 ? parts.join(' ') : `${mins}m`
    }

    return (
        <div className="space-y-4 sm:space-y-6 max-w-3xl">
            <div className="border border-gray-800 rounded-lg p-4 sm:p-5 bg-gray-950 space-y-3 sm:space-y-4">
                <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-800/5 border border-gray-800/10 rounded-lg">
                    <Info className="w-3 h-3 sm:w-4 sm:h-4 text-gray-500 mt-0.5" />
                    <div>
                        <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-0.5 sm:mb-1">Architecture Note</p>
                        <p className="text-[11px] sm:text-[12px] text-gray-500 leading-relaxed">
                            This secret is unique to your project. Use it on your custom backend to verify
                            end-user JWTs.
                        </p>
                    </div>
                </div>
                <h4 className="text-[10px] sm:text-[11px] font-bold text-gray-600 uppercase tracking-wider">Security Policy</h4>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[11px] sm:text-xs font-bold text-gray-300">Account Lockout</p>
                            <p className="text-[9px] sm:text-[10px] text-gray-600">Lock user after {activeProject?.settings?.security?.lockout_policy?.max_failed_attempts || 5} failed attempts</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                className="w-12 bg-black border border-gray-800 rounded px-2 py-1 text-[10px] text-white"
                                value={policyDraft?.lockout_policy?.max_failed_attempts ?? 5}
                                onChange={(e) => handleChange('lockout_policy.max_failed_attempts', parseInt(e.target.value))}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between group cursor-pointer">
                        <div>
                            <p className="text-[11px] sm:text-xs font-bold text-gray-300 group-hover:text-white transition-colors">Session Expiry (Minutes)</p>
                            <p className="text-[9px] sm:text-[10px] text-gray-600">
                                Equivalent to <span className="text-blue-400 font-bold">{formatMinutes(policyDraft?.session_lifetime_minutes || 10080)}</span>
                            </p>
                        </div>
                        <input
                            type="number"
                            className="w-20 bg-black border border-gray-800 rounded px-2 py-1 text-[10px] text-white focus:border-blue-500 transition-colors"
                            value={policyDraft?.session_lifetime_minutes ?? 10080}
                            onChange={(e) => handleChange('session_lifetime_minutes', parseInt(e.target.value))}
                        />
                    </div>

                    {hasChanges && (
                        <div className="pt-2 flex justify-end">
                            <button
                                onClick={handleSave}
                                disabled={loading}
                                className="flex items-center gap-2 px-3 py-1.5 bg-white text-black text-[10px] font-bold uppercase tracking-widest rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                Save Changes
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <div className="bg-gray-900/30 border border-gray-800 rounded-lg p-4 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="p-2 sm:p-3 bg-white/5 rounded-lg border border-white/5">
                        <Key className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="text-[12px] sm:text-sm font-bold">JWT Secret Key</h4>
                        <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5">Used for signing tokens.</p>
                    </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                    <div className="flex flex-col items-end gap-1 sm:gap-2">
                        <div className="flex items-center gap-1 sm:gap-2">
                            <code className="text-[9px] sm:text-[10px] bg-black px-3 sm:px-4 py-1.5 sm:py-2 rounded border border-gray-800 text-white font-mono blur-[4px] hover:blur-0 transition-all cursor-help select-all break-all max-w-[200px] md:max-w-none">
                                {activeProject.jwt_secret || '••••••••••••••••'}
                            </code>
                            <button
                                onClick={() => copyToClipboard(activeProject.jwt_secret)}
                                className="p-2 sm:p-2.5 bg-gray-800 border border-gray-700 rounded hover:bg-gray-700 transition-colors"
                            >
                                {copied ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-500" /> : <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-300" />}
                            </button>
                        </div>
                        <button
                            onClick={() => setShowRotateConfirm(true)}
                            className="text-[9px] sm:text-[10px] font-black text-gray-600 hover:text-red-500 transition-colors uppercase tracking-widest flex items-center gap-1 sm:gap-2"
                        >
                            <RotateCcw className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3", isRotatingSecret && "animate-spin")} />
                            Regenerate Secret
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ConfigSection
