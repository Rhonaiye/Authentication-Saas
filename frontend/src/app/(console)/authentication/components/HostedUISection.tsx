'use client'

import React, { useState, useEffect } from 'react'
import { Globe, Shield, Key, Github, Trash2, CheckCircle2, Loader2, Info, Check, Copy, Zap, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

const ALL_PROVIDERS = [
    { id: 'google', name: 'Google' },
    { id: 'github', name: 'GitHub' },
    { id: 'microsoft', name: 'Microsoft' },
    { id: 'apple', name: 'Apple' },
    { id: 'discord', name: 'Discord' },
    { id: 'slack', name: 'Slack' },
    { id: 'linkedin', name: 'LinkedIn' },
    { id: 'facebook', name: 'Facebook' },
    { id: 'twitter', name: 'Twitter' },
    { id: 'twitch', name: 'Twitch' },
    { id: 'gitlab', name: 'GitLab' },
]

interface HostedUISectionProps {
    activeProject: any
    hostedSettings: any
    setHostedSettings: (settings: any) => void
    saveHostedSettings: () => Promise<void>
    loading: boolean
    copyToClipboard: (text: string) => void
    copied: boolean
}

const HostedUISection = ({
    activeProject,
    hostedSettings,
    setHostedSettings,
    saveHostedSettings,
    loading,
    copyToClipboard,
    copied
}: HostedUISectionProps) => {
    // We need to handle window.location.origin safely
    const [origin, setOrigin] = useState('')

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setOrigin(window.location.origin)
        }
    }, [])

    return (
        <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 min-h-[500px] sm:min-h-[600px] animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Left: Configuration */}
            <div className="space-y-6 sm:space-y-8">
                <div className="space-y-1">
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight">Hosted Auth Experience</h3>
                    <p className="text-xs sm:text-sm text-gray-500">Configure your project's dynamically branded login page.</p>
                </div>
                <div className="p-4 sm:p-6 bg-gray-950 border border-gray-900 rounded-2xl space-y-4 sm:space-y-6">
                    <div className="flex items-center justify-between p-3 sm:p-4 bg-white/5 border border-white/5 rounded-xl">
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className={cn(
                                "w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-colors",
                                hostedSettings.enabled ? "bg-green-500/20 text-green-500" : "bg-white/5 text-gray-600"
                            )}>
                                <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                            </div>
                            <div>
                                <p className="text-[12px] sm:text-sm font-bold">Hosted Login Page</p>
                                <p className="text-[10px] sm:text-[11px] text-gray-500">Enable the Spak-hosted auth gateway</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setHostedSettings({ ...hostedSettings, enabled: !hostedSettings.enabled })}
                            className={cn(
                                "w-10 h-5 sm:w-12 sm:h-6 rounded-full relative transition-all duration-300",
                                hostedSettings.enabled ? "bg-green-500" : "bg-gray-800"
                            )}
                        >
                            <div className={cn(
                                "absolute top-0.5 sm:top-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-white rounded-full transition-all duration-300",
                                hostedSettings.enabled ? "left-5 sm:left-7" : "left-0.5 sm:left-1"
                            )} />
                        </button>
                    </div>
                    {/* Branding Details */}
                    <div className="space-y-4 sm:space-y-5 pt-2">
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <div className="space-y-1 sm:space-y-2">
                                <label className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest ml-0.5 sm:ml-1">Primary Color</label>
                                <div className="flex items-center gap-1 sm:gap-2 bg-gray-900 border border-gray-800 rounded-xl px-2 sm:px-3 py-1.5 sm:py-2">
                                    <input
                                        type="color"
                                        value={hostedSettings.primary_color}
                                        onChange={(e) => setHostedSettings({ ...hostedSettings, primary_color: e.target.value })}
                                        className="w-5 h-5 sm:w-6 sm:h-6 bg-transparent border-none cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={hostedSettings.primary_color}
                                        onChange={(e) => setHostedSettings({ ...hostedSettings, primary_color: e.target.value })}
                                        className="bg-transparent border-none text-[10px] sm:text-xs font-mono text-white outline-none w-full"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1 sm:space-y-2">
                                <label className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest ml-0.5 sm:ml-1">Accent Color</label>
                                <div className="flex items-center gap-1 sm:gap-2 bg-gray-900 border border-gray-800 rounded-xl px-2 sm:px-3 py-1.5 sm:py-2">
                                    <input
                                        type="color"
                                        value={hostedSettings.accent_color}
                                        onChange={(e) => setHostedSettings({ ...hostedSettings, accent_color: e.target.value })}
                                        className="w-5 h-5 sm:w-6 sm:h-6 bg-transparent border-none cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={hostedSettings.accent_color}
                                        onChange={(e) => setHostedSettings({ ...hostedSettings, accent_color: e.target.value })}
                                        className="bg-transparent border-none text-[10px] sm:text-xs font-mono text-white outline-none w-full"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-1 sm:space-y-2">
                            <label className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest ml-0.5 sm:ml-1">Custom Logo URL</label>
                            <div className="relative group">
                                <Shield className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 text-gray-700 group-focus-within:text-white transition-colors" />
                                <input
                                    type="text"
                                    placeholder="https://example.com/logo.png"
                                    value={hostedSettings.logo_url}
                                    onChange={(e) => setHostedSettings({ ...hostedSettings, logo_url: e.target.value })}
                                    className="w-full bg-gray-900 border border-gray-800 rounded-xl py-2.5 sm:py-3 pl-9 sm:pl-11 pr-3 sm:pr-4 text-[10px] sm:text-xs text-white outline-none focus:border-gray-700 transition-all text-base"
                                />
                            </div>
                        </div>
                        <div className="pt-3 sm:pt-4 space-y-3 sm:space-y-4 border-t border-gray-800">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-3 sm:p-4 bg-white/5 border border-white/5 rounded-xl">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className={cn(
                                            "w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-colors",
                                            hostedSettings.oauth_enabled ? "bg-blue-500/20 text-blue-500" : "bg-white/5 text-gray-600"
                                        )}>
                                            <Key className="w-4 h-4 sm:w-5 sm:h-5" />
                                        </div>
                                        <div>
                                            <p className="text-[12px] sm:text-sm font-bold">OAuth on Hosted UI</p>
                                            <p className="text-[10px] sm:text-[11px] text-gray-500">Show OAuth login buttons on hosted page</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setHostedSettings({ ...hostedSettings, oauth_enabled: !hostedSettings.oauth_enabled })}
                                        className={cn(
                                            "w-10 h-5 sm:w-12 sm:h-6 rounded-full relative transition-all duration-300",
                                            hostedSettings.oauth_enabled ? "bg-blue-500" : "bg-gray-800"
                                        )}
                                    >
                                        <div className={cn(
                                            "absolute top-0.5 sm:top-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-white rounded-full transition-all duration-300",
                                            hostedSettings.oauth_enabled ? "left-5 sm:left-7" : "left-0.5 sm:left-1"
                                        )} />
                                    </button>
                                </div>

                                {hostedSettings.oauth_enabled && (
                                    <div className="space-y-2 pl-4 sm:pl-14 animate-in slide-in-from-top-2 duration-300">
                                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                                            Select providers to show on Hosted UI. (Must also be Active in OAuth settings)
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                            {ALL_PROVIDERS.map((p) => (
                                                <div key={p.id} className="flex items-center justify-between p-2.5 sm:p-3 bg-black border border-gray-900 rounded-xl hover:border-gray-800 transition-colors">
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-[11px] font-bold text-gray-400">{p.name}</p>
                                                    </div>
                                                    <button
                                                        onClick={() => setHostedSettings({
                                                            ...hostedSettings,
                                                            oauth_providers: {
                                                                ...hostedSettings.oauth_providers,
                                                                [p.id]: !hostedSettings.oauth_providers?.[p.id]
                                                            }
                                                        })}
                                                        className={cn(
                                                            "w-8 h-4 sm:w-8.5 sm:h-4 rounded-full relative transition-all duration-300",
                                                            hostedSettings.oauth_providers?.[p.id] ? "bg-blue-500/50" : "bg-gray-900"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all duration-300",
                                                            hostedSettings.oauth_providers?.[p.id] ? "left-[18px]" : "left-0.5"
                                                        )} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest ml-0.5 sm:ml-1">Allowed Redirect URLs</label>
                                <button
                                    onClick={() => setHostedSettings({
                                        ...hostedSettings,
                                        allowed_redirect_urls: [...hostedSettings.allowed_redirect_urls, '']
                                    })}
                                    className="text-[9px] sm:text-[10px] font-bold text-gray-500 hover:text-gray-400 transition-colors"
                                >
                                    + Add URL
                                </button>
                            </div>
                            <div className="space-y-2 sm:space-y-2">
                                {hostedSettings.allowed_redirect_urls.map((url: string, idx: number) => (
                                    <div key={idx} className="flex gap-1 sm:gap-2">
                                        <input
                                            type="text"
                                            placeholder="https://your-app.com/callback"
                                            value={url}
                                            onChange={(e) => {
                                                const newUrls = [...hostedSettings.allowed_redirect_urls]
                                                newUrls[idx] = e.target.value
                                                setHostedSettings({ ...hostedSettings, allowed_redirect_urls: newUrls })
                                            }}
                                            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 text-[10px] sm:text-xs text-white outline-none focus:border-gray-700 text-base"
                                        />
                                        <button
                                            onClick={() => {
                                                const newUrls = hostedSettings.allowed_redirect_urls.filter((_: any, i: number) => i !== idx)
                                                setHostedSettings({ ...hostedSettings, allowed_redirect_urls: newUrls })
                                            }}
                                            className="p-2 sm:p-3 bg-red-500/5 hover:bg-red-500/10 text-red-500 rounded-xl border border-red-500/10 transition-colors"
                                        >
                                            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                                        </button>
                                    </div>
                                ))}
                                {hostedSettings.allowed_redirect_urls.length === 0 && (
                                    <p className="text-[9px] sm:text-[10px] text-gray-700 italic py-1 sm:py-2">No redirect URLs configured.</p>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={saveHostedSettings}
                        disabled={loading}
                        className="w-full bg-white text-black font-bold py-3 sm:py-3.5 rounded-xl hover:bg-white/90 transition-all flex items-center justify-center gap-2 text-[12px] sm:text-sm"
                    >
                        {loading ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                        Save Hosted Configuration
                    </button>
                </div>
                {hostedSettings.enabled && origin && (
                    <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-500">
                        <div className="p-3 sm:p-4 bg-gray-800/5 border border-gray-800/10 rounded-xl flex items-start gap-3 sm:gap-4">
                            <div className="p-1.5 sm:p-2 bg-gray-800/10 rounded-lg">
                                <Info className="w-3 h-3 sm:w-4 sm:h-4 text-gray-500" />
                            </div>
                            <div className="space-y-0.5 sm:space-y-1">
                                <p className="text-[10px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-widest">Public Access URL</p>
                                <div className="flex items-center gap-1 sm:gap-2">
                                    <code className="text-[10px] sm:text-xs text-gray-300 font-mono break-all">{`${origin}/hosted/${activeProject.id}`}</code>
                                    <button
                                        onClick={() => copyToClipboard(`${origin}/hosted/${activeProject.id}`)}
                                        className="p-1 sm:p-1.5 hover:bg-white/5 rounded transition-colors text-gray-600 hover:text-white"
                                    >
                                        {copied ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-500" /> : <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {/* Right: Real-time Preview */}
            <div className="relative">
                <div className="sticky top-4 sm:top-8 space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between px-1 sm:px-2">
                        <label className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest">Live Experience Preview</label>
                        <div className="flex items-center gap-1 sm:gap-1.5">
                            <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[9px] sm:text-[10px] font-bold text-gray-600">Real-time rendering</span>
                        </div>
                    </div>
                    <div className="aspect-[4/5] rounded-[1.5rem] sm:rounded-[2rem] border-[4px] sm:border-[6px] border-gray-900 overflow-hidden bg-black shadow-2xl relative">
                        {/* Preview Content */}
                        <div className="p-6 sm:p-8 h-full flex flex-col items-center justify-center scale-90 sm:scale-90 translate-y-[-5px] sm:translate-y-[-10px]">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gray-900 border border-gray-900 shadow-xl mb-4 sm:mb-6 flex items-center justify-center">
                                {hostedSettings.logo_url ? (
                                    <img src={hostedSettings.logo_url} className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                                ) : (
                                    <Shield className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: hostedSettings.accent_color }} />
                                )}
                            </div>
                            <h4 className="text-base sm:text-lg font-bold mb-1">{activeProject.name}</h4>
                            <div className="w-full space-y-3 sm:space-y-4 pt-4">
                                <div className="h-8 sm:h-10 bg-gray-900 border border-gray-800 rounded-lg" />
                                <div className="h-8 sm:h-10 bg-gray-900 border border-gray-800 rounded-lg" />
                                <div
                                    className="h-8 sm:h-10 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: hostedSettings.accent_color }}
                                >
                                    <div className="h-2.5 sm:h-3 w-12 sm:w-16 bg-white/20 rounded-full" />
                                </div>

                                {/* Preview Social Buttons */}
                                {hostedSettings.oauth_enabled && Object.values(hostedSettings.oauth_providers || {}).some(v => v) && (
                                    <div className="pt-2 space-y-2">
                                        <div className="flex items-center gap-2">
                                            <div className="h-px flex-1 bg-gray-900" />
                                            <span className="text-[8px] font-black text-gray-700 uppercase">or</span>
                                            <div className="h-px flex-1 bg-gray-900" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {ALL_PROVIDERS.filter(p => hostedSettings.oauth_providers?.[p.id]).slice(0, 4).map(p => (
                                                <div key={p.id} className="h-7 bg-gray-900 border border-gray-800 rounded-lg flex items-center justify-center">
                                                    <div className="w-2.5 h-2.5 bg-gray-700 rounded-full" />
                                                </div>
                                            ))}
                                            {Object.values(hostedSettings.oauth_providers || {}).filter(v => v).length > 4 && (
                                                <div className="h-7 bg-gray-900 border border-gray-800 rounded-lg flex items-center justify-center">
                                                    <MoreHorizontal className="w-3 h-3 text-gray-700" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default HostedUISection
