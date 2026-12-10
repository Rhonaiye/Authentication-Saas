'use client'

import React, { useState } from 'react'
import { Info, FileCode, Copy, Check, Terminal, ArrowRight } from 'lucide-react'
import { RiCodeSSlashLine } from 'react-icons/ri'
import { cn } from '@/lib/utils'
import { getEndpointDefinitions, getCodeExamples } from '../constants'

interface EndpointsSectionProps {
    activeProject: any
}

const EndpointsSection = ({ activeProject }: EndpointsSectionProps) => {
    const [selectedEndpoint, setSelectedEndpoint] = useState<string | null>('signup')
    const [copied, setCopied] = useState(false)
    const [activeTab, setActiveTab] = useState<'js' | 'py' | 'curl' | 'backend' | 'edge'>('js')

    const endpoints = getEndpointDefinitions(activeProject.id)
    const codeExamples: any = getCodeExamples(activeProject, selectedEndpoint || 'login')

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const categories = [
        {
            category: 'Authentication',
            items: [
                { id: 'signup', title: 'User Signup', method: 'POST' },
                { id: 'login', title: 'User Login', method: 'POST' },
                { id: 'forgot-password', title: 'Request Password Reset', method: 'POST' },
                { id: 'reset-password', title: 'Confirm Password Reset', method: 'POST' },
                { id: 'me', title: 'Identity (Me)', method: 'GET' }
            ]
        },
        {
            category: 'Two-Factor Auth',
            items: [
                { id: '2fa-setup', title: 'Setup 2FA', method: 'POST' },
                { id: '2fa-confirm', title: 'Confirm 2FA', method: 'POST' },
                { id: '2fa-disable', title: 'Disable 2FA', method: 'POST' }
            ]
        },
        {
            category: 'Passwordless',
            items: [
                { id: 'magic-request', title: 'Magic Link Req', method: 'POST' },
                { id: 'magic-verify', title: 'Magic Link Ver', method: 'POST' }
            ]
        },
        {
            category: 'Sessions',
            items: [
                { id: 'sessions-list', title: 'List Sessions', method: 'GET' },
                { id: 'session-revoke', title: 'Revoke Session', method: 'DELETE' },
                { id: 'session-trust', title: 'Trust Device', method: 'POST' }
            ]
        },
        {
            category: 'Security',
            items: [
                { id: 'revoke-token', title: 'Revoke Token', method: 'POST' },
                { id: 'activity', title: 'Audit Activity', method: 'GET' }
            ]
        },
        {
            category: 'Infrastructure',
            items: [
                { id: 'jwks', title: 'Edge JWKS', method: 'GET' },
                { id: 'stats', title: 'Auth Analytics', method: 'GET' }
            ]
        },
        {
            category: 'Hosted UI & OAuth2',
            items: [
                { id: 'hosted-config', title: 'Get UI Config', method: 'GET' },
                { id: 'hosted-exchange', title: 'Exchange Code', method: 'POST' },
                { id: 'oauth-initiate', title: 'OAuth Initiate', method: 'POST' },
                { id: 'oauth-callback', title: 'OAuth Callback', method: 'POST' },
                { id: 'oauth-providers', title: 'List Providers', method: 'GET' }
            ]
        }
    ]

    const ep = endpoints.find(i => i.id === selectedEndpoint) || endpoints[0]

    return (
        <div className="space-y-8">
            {/* OAuth2 Flow Explanation */}
            <div className="bg-gradient-to-br from-indigo-950/40 to-purple-900/20 border border-indigo-500/20 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
                <div className="flex flex-col gap-6">
                    <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                            <Info className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2 tracking-tight">Understanding OAuth2 Authorization Code Flow</h3>
                            <p className="text-sm text-indigo-200/70 leading-relaxed max-w-3xl">
                                The "Exchange Code" endpoint implements the secure OAuth2 Authorization Code Grant flow. This is the industry standard for authenticating users via third-party providers like Google or GitHub without handling their passwords.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2">
                        {/* Step 1 */}
                        <div className="relative group">
                            <div className="bg-black/40 border border-white/5 rounded-xl p-5 h-full hover:border-indigo-500/30 hover:bg-indigo-950/20 transition-all">
                                <span className="text-4xl font-black text-white/5 absolute -top-2 right-2">1</span>
                                <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                                    <span className="w-5 h-5 rounded bg-indigo-500/20 text-indigo-400 text-[10px] flex items-center justify-center">01</span>
                                    Initiate
                                </h4>
                                <p className="text-xs text-gray-400 leading-relaxed">
                                    <strong className="text-gray-200">User clicks "Login"</strong><br />
                                    Redirected to the provider's (e.g., Google) consent screen.
                                </p>
                            </div>
                            <div className="hidden md:block absolute top-1/2 -right-4 -translate-y-1/2 z-10 text-indigo-500/50 group-hover:text-indigo-400 transition-colors">
                                <ArrowRight className="w-6 h-6" />
                            </div>
                        </div>

                        {/* Step 2 */}
                        <div className="relative group">
                            <div className="bg-black/40 border border-white/5 rounded-xl p-5 h-full hover:border-indigo-500/30 hover:bg-indigo-950/20 transition-all">
                                <span className="text-4xl font-black text-white/5 absolute -top-2 right-2">2</span>
                                <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                                    <span className="w-5 h-5 rounded bg-indigo-500/20 text-indigo-400 text-[10px] flex items-center justify-center">02</span>
                                    Authorize
                                </h4>
                                <p className="text-xs text-gray-400 leading-relaxed">
                                    <strong className="text-gray-200">User grants access</strong><br />
                                    Provider redirects back with a temporary <code className="bg-indigo-500/10 text-indigo-300 px-1 py-0.5 rounded text-[10px] font-mono">authorization_code</code>.
                                </p>
                            </div>
                            <div className="hidden md:block absolute top-1/2 -right-4 -translate-y-1/2 z-10 text-indigo-500/50 group-hover:text-indigo-400 transition-colors">
                                <ArrowRight className="w-6 h-6" />
                            </div>
                        </div>

                        {/* Step 3 */}
                        <div className="relative group">
                            <div className="bg-black/40 border border-white/5 rounded-xl p-5 h-full hover:border-indigo-500/30 hover:bg-indigo-950/20 transition-all">
                                <span className="text-4xl font-black text-white/5 absolute -top-2 right-2">3</span>
                                <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                                    <span className="w-5 h-5 rounded bg-indigo-500/20 text-indigo-400 text-[10px] flex items-center justify-center">03</span>
                                    Exchange
                                </h4>
                                <p className="text-xs text-gray-400 leading-relaxed">
                                    <strong className="text-gray-200">Send code to backend</strong><br />
                                    Your frontend securely sends this code to the Exchange endpoint.
                                </p>
                            </div>
                            <div className="hidden md:block absolute top-1/2 -right-4 -translate-y-1/2 z-10 text-indigo-500/50 group-hover:text-indigo-400 transition-colors">
                                <ArrowRight className="w-6 h-6" />
                            </div>
                        </div>

                        {/* Step 4 */}
                        <div className="relative group">
                            <div className="bg-black/40 border border-white/5 rounded-xl p-5 h-full hover:border-indigo-500/30 hover:bg-green-900/20 hover:border-green-500/30 transition-all">
                                <span className="text-4xl font-black text-white/5 absolute -top-2 right-2">4</span>
                                <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                                    <span className="w-5 h-5 rounded bg-green-500/20 text-green-400 text-[10px] flex items-center justify-center">04</span>
                                    Authenticate
                                </h4>
                                <p className="text-xs text-gray-400 leading-relaxed">
                                    <strong className="text-gray-200">Receive session tokens</strong><br />
                                    Backend returns access/refresh tokens. User is logged in!
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-2 text-[11px] font-medium text-indigo-300/60 bg-indigo-950/30 inline-block px-3 py-1.5 rounded-lg border border-indigo-500/10">
                        <Terminal className="w-3.5 h-3.5 inline mr-1.5 align-text-bottom" />
                        See the "Exchange Code" and "OAuth Initiate/Callback" endpoints below for complete examples of each step.
                    </div>
                </div>
            </div>

            {/* Endpoints List */}
            <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 min-h-[500px] sm:min-h-[600px] max-w-full overflow-hidden">
                <div className="w-full lg:w-72 space-y-6 sm:space-y-8 flex-shrink-0">
                    {categories.map((cat, i) => (
                        <div key={i} className="space-y-1 sm:space-y-2">
                            <p className="text-[9px] sm:text-[10px] font-black text-gray-700 uppercase tracking-widest pl-1 sm:pl-2">{cat.category}</p>
                            <div className="grid gap-0.5 sm:gap-1">
                                {cat.items.map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => setSelectedEndpoint(item.id)}
                                        className={cn(
                                            "w-full text-left px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-all group border",
                                            selectedEndpoint === item.id
                                                ? "bg-gray-900 border-gray-800 text-white" :
                                                "border-transparent text-gray-500 hover:text-white hover:bg-gray-900/50"
                                        )}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] sm:text-[12px] font-medium">{item.title}</span>
                                            <span className={cn(
                                                "text-[7px] sm:text-[8px] font-black px-1 py-0.5 rounded",
                                                item.method === 'POST' ? "text-gray-500 bg-gray-500/10" :
                                                    item.method === 'GET' ? "text-gray-500 bg-gray-500/10" :
                                                        item.method === 'DELETE' ? "text-gray-500 bg-gray-500/10" : "text-gray-600 bg-gray-900"
                                            )}>{item.method}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="space-y-4 sm:space-y-6">
                        <div className="border border-gray-800 rounded-2xl bg-gray-950 overflow-hidden">
                            <div className="p-6 sm:p-8 border-b border-gray-800 bg-gradient-to-br from-gray-900 to-black">
                                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                                    <span className={cn(
                                        "text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded",
                                        ep.method === 'POST' ? "text-gray-500 bg-gray-500/10" :
                                            ep.method === 'GET' ? "text-gray-500 bg-gray-500/10" :
                                                ep.method === 'DELETE' ? "text-gray-500 bg-gray-500/10" : "text-gray-600 bg-gray-900"
                                    )}>{ep.method}</span>
                                    <h2 className="text-lg sm:text-xl font-bold text-white">{ep.title}</h2>
                                </div>
                                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-2xl">{ep.desc}</p>
                                <div className="mt-4 sm:mt-6 flex items-center gap-1 sm:gap-2 p-2 sm:p-3 bg-black border border-gray-800 rounded-xl group/path overflow-hidden">
                                    <code className="text-[10px] sm:text-[11px] text-gray-300 font-mono flex-shrink-0 break-all break-words flex-1 min-w-0">{ep.path}</code>
                                    <button
                                        onClick={() => copyToClipboard(ep.path)}
                                        className="p-1 sm:p-1.5 hover:bg-gray-900 rounded transition-colors text-gray-600 hover:text-white"
                                    >
                                        {copied ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-500" /> : <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                                    </button>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div className="p-6 sm:p-8 border-b md:border-b-0 md:border-r border-gray-800">
                                    <h4 className="text-[9px] sm:text-[10px] font-black text-gray-700 uppercase tracking-widest mb-4 sm:mb-6 border-b border-gray-800 pb-1 sm:pb-2">Request Payload</h4>
                                    <pre className="text-[11px] sm:text-[12px] text-gray-400 font-mono bg-black/50 p-3 sm:p-4 rounded-xl border border-gray-900 overflow-hidden whitespace-pre-wrap break-words">
                                        {typeof ep.payload === 'string' ? ep.payload : JSON.stringify(ep.payload, null, 2)}
                                    </pre>
                                </div>
                                <div className="p-6 sm:p-8 bg-gray-900">
                                    <h4 className="text-[9px] sm:text-[10px] font-black text-gray-700 uppercase tracking-widest mb-4 sm:mb-6 border-b border-gray-800 pb-1 sm:pb-2">Sample Response</h4>
                                    <pre className="text-[11px] sm:text-[12px] text-gray-400 font-mono bg-black/50 p-3 sm:p-4 rounded-xl border border-gray-900 overflow-hidden whitespace-pre-wrap break-words">
                                        {JSON.stringify(ep.res, null, 2)}
                                    </pre>
                                </div>
                            </div>
                        </div>
                        <div className="v-card !p-0 overflow-hidden">
                            <div className="bg-gray-900 px-4 sm:px-5 py-2.5 sm:py-3 border-b border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    {['js', 'py', 'curl', 'backend', 'edge'].map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab as any)}
                                            className={cn(
                                                "px-3 py-1 rounded text-[10px] font-bold uppercase transition-all",
                                                activeTab === tab ? "bg-white text-black" : "text-gray-500 hover:text-gray-300"
                                            )}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="p-4 sm:p-6">
                                <div className="bg-gray-900 rounded-md p-4 sm:p-5 border border-gray-800 relative group overflow-hidden">
                                    <div className="absolute right-3 sm:right-4 top-3 sm:top-4">
                                        <RiCodeSSlashLine className="w-6 h-6 sm:w-8 sm:h-8 text-white/[0.03]" />
                                    </div>
                                    <pre className="text-[10px] sm:text-[11px] text-gray-300 font-mono leading-relaxed overflow-hidden break-words whitespace-pre-wrap">
                                        {codeExamples[activeTab].code}
                                    </pre>
                                    <button
                                        onClick={() => copyToClipboard(codeExamples[activeTab].code)}
                                        className="absolute top-3 right-3 p-1.5 bg-black/50 rounded border border-white/5 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default EndpointsSection
