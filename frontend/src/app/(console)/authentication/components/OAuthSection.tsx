'use client'

import React, { useState, useEffect } from 'react'
import { Globe, Github, Info, Terminal, ChevronDown, ChevronUp, CheckCircle, ExternalLink, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

interface OAuthSectionProps {
    oauthConfigs: Record<string, { clientId: string, clientSecret: string, isEnabled: boolean }>
    setOauthConfigs: (configs: any) => void
    handleUpdateOAuth: (provider: string) => void
    handleToggleOAuth: (provider: string, isEnabled: boolean) => void
    activeProject: any
}

const ALL_PROVIDERS = [
    {
        id: 'google',
        name: 'Google',
        color: '#4285F4',
        description: 'Most popular – covers Gmail, YouTube, Google Workspace.',
        setupUrl: 'https://console.developers.google.com/',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
        ),
    },
    {
        id: 'github',
        name: 'GitHub',
        color: '#fff',
        description: 'Essential for developer-focused products.',
        setupUrl: 'https://github.com/settings/developers',
        Icon: () => <Github className="w-5 h-5 text-white" />,
    },
    {
        id: 'microsoft',
        name: 'Microsoft',
        color: '#00A4EF',
        description: 'Azure AD / Entra ID for enterprise organizations.',
        setupUrl: 'https://portal.azure.com/',
        Icon: () => (
            <svg viewBox="0 0 21 21" className="w-5 h-5">
                <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
            </svg>
        ),
    },
    {
        id: 'discord',
        name: 'Discord',
        color: '#5865F2',
        description: 'Perfect for gaming, communities, and creator platforms.',
        setupUrl: 'https://discord.com/developers/applications',
        Icon: () => (
            <svg viewBox="0 0 127.14 96.36" className="w-5 h-5" fill="#5865F2">
                <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z" />
            </svg>
        ),
    },
    {
        id: 'slack',
        name: 'Slack',
        color: '#4A154B',
        description: 'B2B SaaS must-have for workspace-based products.',
        setupUrl: 'https://api.slack.com/apps',
        Icon: () => (
            <svg viewBox="0 0 54 54" className="w-5 h-5">
                <path d="M19.712.133a5.381 5.381 0 0 0-5.376 5.387 5.381 5.381 0 0 0 5.376 5.386h5.376V5.52A5.381 5.381 0 0 0 19.712.133z" fill="#E01E5A" />
                <path d="M19.712 16.033H5.376A5.381 5.381 0 0 0 0 21.42a5.381 5.381 0 0 0 5.376 5.386h14.336a5.381 5.381 0 0 0 5.376-5.386 5.381 5.381 0 0 0-5.376-5.387z" fill="#E01E5A" />
                <path d="M54 21.42a5.381 5.381 0 0 0-5.376-5.387 5.381 5.381 0 0 0-5.376 5.387v5.386h5.376A5.381 5.381 0 0 0 54 21.42z" fill="#2EB67D" />
                <path d="M37.968 21.42V5.52A5.381 5.381 0 0 0 32.592.133a5.381 5.381 0 0 0-5.376 5.387v15.9a5.381 5.381 0 0 0 5.376 5.386 5.381 5.381 0 0 0 5.376-5.386z" fill="#2EB67D" />
                <path d="M32.592 54a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386h-5.376v5.386A5.381 5.381 0 0 0 32.592 54z" fill="#ECB22E" />
                <path d="M32.592 37.68H48.624a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386H32.592a5.381 5.381 0 0 0-5.376 5.386 5.381 5.381 0 0 0 5.376 5.387z" fill="#ECB22E" />
                <path d="M0 32.293a5.381 5.381 0 0 0 5.376 5.387 5.381 5.381 0 0 0 5.376-5.387v-5.386H5.376A5.381 5.381 0 0 0 0 32.293z" fill="#36C5F0" />
                <path d="M16.032 32.293V48.613A5.381 5.381 0 0 0 21.408 54a5.381 5.381 0 0 0 5.376-5.387V32.293a5.381 5.381 0 0 0-5.376-5.386 5.381 5.381 0 0 0-5.376 5.386z" fill="#36C5F0" />
            </svg>
        ),
    },
    {
        id: 'apple',
        name: 'Apple',
        color: '#fff',
        description: 'Required on iOS apps. Premium user base.',
        setupUrl: 'https://developer.apple.com/sign-in-with-apple/',
        Icon: () => (
            <svg viewBox="0 0 814 1000" className="w-5 h-5" fill="white">
                <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 790.8 0 663.2 0 541.8c0-207.7 134.8-317.5 267.2-317.5 70.5 0 129.5 46.4 173.3 46.4 42 0 108.3-49.4 190.8-49.4l41.2.1zm-77.2-183.9c33.1-39.5 56.4-94.1 56.4-148.6 0-7.6-.6-15.2-1.9-21.9-53.6 1.9-117.1 34.8-155.3 79.7-29.2 33.1-57 87.7-57 143.2 0 8.3 1.3 16.6 1.9 19.2 3.2.6 8.3 1.3 13.6 1.3 47.8 0 109.4-31.7 142.3-72.9z" />
            </svg>
        ),
    },
    {
        id: 'linkedin',
        name: 'LinkedIn',
        color: '#0A66C2',
        description: 'Professional networks, B2B lead generation.',
        setupUrl: 'https://www.linkedin.com/developers/apps',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#0A66C2">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
        ),
    },
    {
        id: 'facebook',
        name: 'Facebook',
        color: '#1877F2',
        description: 'Huge user base; consumer-facing apps.',
        setupUrl: 'https://developers.facebook.com/apps/',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
        ),
    },
    {
        id: 'twitter',
        name: 'Twitter / X',
        color: '#000',
        description: 'Viral consumer apps and real-time platforms.',
        setupUrl: 'https://developer.twitter.com/en/portal/dashboard',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="white">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.738l7.726-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
        ),
    },
    {
        id: 'gitlab',
        name: 'GitLab',
        color: '#FC6D26',
        description: 'Self-hosted code platforms and DevOps teams.',
        setupUrl: 'https://gitlab.com/-/profile/applications',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#FC6D26">
                <path d="M22.65 14.39L12 22.13 1.35 14.39a.84.84 0 0 1-.3-.94l1.22-3.78 2.44-7.51A.42.42 0 0 1 4.82 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.49h8.1l2.44-7.51A.42.42 0 0 1 18.6 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.51L23 13.45a.84.84 0 0 1-.35.94z" />
            </svg>
        ),
    },
    {
        id: 'twitch',
        name: 'Twitch',
        color: '#9146FF',
        description: 'Live streaming, gaming, and interactive platforms.',
        setupUrl: 'https://dev.twitch.tv/console/apps',
        Icon: () => (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#9146FF">
                <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
            </svg>
        ),
    },
]

const OAuthSection = ({
    oauthConfigs,
    setOauthConfigs,
    handleUpdateOAuth,
    handleToggleOAuth,
    activeProject
}: OAuthSectionProps) => {
    const [origin, setOrigin] = useState('')
    const [expandedProviders, setExpandedProviders] = useState<Record<string, boolean>>({})

    useEffect(() => {
        if (typeof window !== 'undefined') setOrigin(window.location.origin)
    }, [])

    const toggleExpanded = (id: string) => {
        setExpandedProviders(prev => ({ ...prev, [id]: !prev[id] }))
    }

    const enabledCount = ALL_PROVIDERS.filter(p => oauthConfigs[p.id]?.isEnabled).length

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-lg font-bold">OAuth & Social Login Providers</h3>
                    <p className="text-xs text-gray-500 mt-1">
                        Configure API credentials and master availability. {enabledCount} of {ALL_PROVIDERS.length} active.
                    </p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-full">
                    <Zap className="w-3 h-3 text-purple-400" />
                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">11 Providers</span>
                </div>
            </div>

            {/* Provider Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {ALL_PROVIDERS.map((provider) => {
                    const cfg = oauthConfigs[provider.id]
                    const isEnabled = cfg?.isEnabled ?? false
                    const isExpanded = expandedProviders[provider.id] ?? false
                    const isConfigured = !!(cfg?.clientId && cfg?.clientSecret)
                    const ProviderIcon = provider.Icon

                    return (
                        <div key={provider.id} className={cn(
                            "group border rounded-2xl overflow-hidden transition-all duration-300",
                            isExpanded ? "bg-[#050505] border-gray-800 shadow-2xl" :
                                isEnabled ? "bg-[#050505] border-gray-800/80 shadow-md hover:border-gray-700"
                                    : "bg-black border-gray-900 hover:border-gray-800 opacity-80 hover:opacity-100"
                        )}>
                            {/* Header row */}
                            <div
                                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer relative"
                                onClick={() => toggleExpanded(provider.id)}
                            >
                                {/* Background hover effect */}
                                <div className="absolute inset-0 bg-white/[0.02] opacity-0 group-hover:opacity-100 transition-opacity" />

                                <div className="flex items-center gap-3 relative z-10">
                                    <div className="w-9 h-9 rounded-xl bg-black border border-gray-800 flex items-center justify-center shrink-0">
                                        <ProviderIcon />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("font-bold text-sm", !isEnabled && "text-gray-400")}>{provider.name}</span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <div className={cn(
                                                "w-1.5 h-1.5 rounded-full",
                                                isEnabled ? "bg-green-500" : (isConfigured ? "bg-gray-500" : "bg-red-500")
                                            )} />
                                            <span className={cn(
                                                "text-[9px] font-bold uppercase tracking-wider",
                                                isEnabled ? "text-green-500" : (isConfigured ? "text-gray-500" : "text-gray-600")
                                            )}>
                                                {isEnabled ? 'Active' : (isConfigured ? 'Disabled' : 'Not Configured')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 relative z-10">
                                    {/* Toggle - only show if configured, else show configure pill */}
                                    {isConfigured ? (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                handleToggleOAuth(provider.id, !isEnabled)
                                            }}
                                            title={isEnabled ? "Disable globally" : "Enable globally"}
                                            className={cn(
                                                "w-10 h-5 rounded-full relative transition-all duration-300 shrink-0",
                                                isEnabled ? "bg-green-500" : "bg-gray-800"
                                            )}
                                        >
                                            <div className={cn(
                                                "absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all duration-300",
                                                isEnabled ? "left-[22px]" : "left-0.5"
                                            )} />
                                        </button>
                                    ) : (
                                        <span className="text-[9px] font-bold tracking-widest uppercase border border-white/10 bg-white/5 text-white/50 px-2 py-1 rounded">
                                            Setup
                                        </span>
                                    )}

                                    <div className={cn(
                                        "p-1.5 rounded-md transition-colors",
                                        isExpanded ? "bg-white/10" : "group-hover:bg-white/5"
                                    )}>
                                        {isExpanded
                                            ? <ChevronUp className="w-4 h-4 text-gray-400" />
                                            : <ChevronDown className="w-4 h-4 text-gray-400" />}
                                    </div>
                                </div>
                            </div>

                            {/* Expanded form */}
                            {isExpanded && (
                                <div className="p-4 pt-0 space-y-4 border-t border-gray-900">
                                    <p className="text-[11px] text-gray-500 pt-3">{provider.description}</p>

                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Client ID</label>
                                            <input
                                                type="text"
                                                placeholder="Enter Client ID"
                                                value={cfg?.clientId || ''}
                                                onChange={(e) => setOauthConfigs((prev: any) => ({
                                                    ...prev,
                                                    [provider.id]: { ...cfg, clientId: e.target.value }
                                                }))}
                                                className="w-full bg-black border border-gray-800 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-gray-600 transition-all font-mono"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Client Secret</label>
                                            <input
                                                type="password"
                                                placeholder="••••••••••••"
                                                value={cfg?.clientSecret || ''}
                                                onChange={(e) => setOauthConfigs((prev: any) => ({
                                                    ...prev,
                                                    [provider.id]: { ...cfg, clientSecret: e.target.value }
                                                }))}
                                                className="w-full bg-black border border-gray-800 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-gray-600 transition-all font-mono"
                                            />
                                        </div>
                                    </div>

                                    {origin && (
                                        <div className="bg-gray-900/60 rounded-xl p-3 border border-gray-800 space-y-2">
                                            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest flex items-center gap-2">
                                                <Terminal className="w-3 h-3" /> Callback URI
                                            </p>
                                            <div className="flex items-center gap-2 bg-black border border-gray-800 rounded-lg px-2 py-1.5 font-mono text-[10px]">
                                                <span className="text-gray-400 truncate">{`${origin}/hosted/${activeProject?.id}?provider=${provider.id}`}</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between py-2 border-t border-gray-900 mt-2">
                                        <div className="space-y-0.5">
                                            <p className="text-[11px] font-bold text-white">Enable Provider</p>
                                            <p className="text-[9px] text-gray-500">Allow users to sign in with {provider.name}</p>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                if (isConfigured) {
                                                    handleToggleOAuth(provider.id, !isEnabled)
                                                } else {
                                                    setOauthConfigs((prev: any) => ({
                                                        ...prev,
                                                        [provider.id]: { ...cfg, isEnabled: !isEnabled }
                                                    }))
                                                }
                                            }}
                                            className={cn(
                                                "w-10 h-5 rounded-full relative transition-all duration-300 shrink-0",
                                                isEnabled ? "bg-green-500" : "bg-gray-800"
                                            )}
                                        >
                                            <div className={cn(
                                                "absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all duration-300",
                                                isEnabled ? "left-[22px]" : "left-0.5"
                                            )} />
                                        </button>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleUpdateOAuth(provider.id)}
                                            className="flex-1 py-2.5 bg-white text-black text-xs font-black uppercase tracking-widest rounded-xl hover:bg-gray-200 active:scale-[0.98] transition-all"
                                        >
                                            Save
                                        </button>
                                        <a
                                            href={provider.setupUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-900 text-gray-400 text-xs font-bold rounded-xl hover:bg-gray-800 transition-colors border border-gray-800"
                                        >
                                            <ExternalLink className="w-3 h-3" />
                                            Setup Guide
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Cross-link */}
            <div className="pt-2 flex flex-wrap gap-3 text-[11px] text-gray-600">
                <span>→ Need to restrict access? Configure</span>
                <a href="/authentication/security" className="text-blue-400 hover:underline">IP Allowlist & Lockout Policy</a>
                <span>or review</span>
                <a href="/authentication/sessions" className="text-blue-400 hover:underline">Active Sessions</a>
            </div>
        </div>
    )
}

export default OAuthSection
