'use client'

import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import axios from 'axios'
import {
    Shield,
    Mail,
    Lock,
    ArrowRight,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Fingerprint,
    Info,
    Github,
    Globe,
    Zap,
    MoreHorizontal
} from 'lucide-react'
import { cn } from '@/lib/utils'

const ALL_PROVIDERS = [
    {
        id: 'google',
        name: 'Google',
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
        )
    },
    { id: 'github', name: 'GitHub', icon: <Github className="w-4 h-4" /> },
    {
        id: 'microsoft',
        name: 'Microsoft',
        icon: (
            <svg className="w-4 h-4" viewBox="0 0 23 23">
                <path fill="#f3f3f3" d="M0 0h11v11H0z" />
                <path fill="#f3f3f3" d="M12 0h11v11H12z" />
                <path fill="#f3f3f3" d="M0 12h11v11H0z" />
                <path fill="#f3f3f3" d="M12 12h11v11H12z" />
            </svg>
        )
    },
    { id: 'apple', name: 'Apple', icon: <Zap className="w-4 h-4" /> },
    { id: 'discord', name: 'Discord', icon: <Globe className="w-4 h-4" /> },
    { id: 'slack', name: 'Slack', icon: <Globe className="w-4 h-4" /> },
    { id: 'linkedin', name: 'LinkedIn', icon: <Globe className="w-4 h-4" /> },
    { id: 'facebook', name: 'Facebook', icon: <Globe className="w-4 h-4" /> },
    { id: 'twitter', name: 'Twitter', icon: <Globe className="w-4 h-4" /> },
    { id: 'twitch', name: 'Twitch', icon: <Globe className="w-4 h-4" /> },
    { id: 'gitlab', name: 'GitLab', icon: <Globe className="w-4 h-4" /> },
]

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'

export default function HostedAuthPage() {
    const params = useParams()
    const searchParams = useSearchParams()
    const router = useRouter()
    const projectId = params.projectId
    const [redirectUri, setRedirectUri] = useState('')

    const [config, setConfig] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: ''
    })
    const [submitting, setSubmitting] = useState(false)
    const [success, setSuccess] = useState<string | null>(null)

    // Persist redirect_uri so it's not lost during OAuth redirects
    useEffect(() => {
        const urlRedirect = searchParams.get('redirect_uri')
        const storageKey = `spak_auth_redirect_${projectId}`

        if (urlRedirect) {
            setRedirectUri(urlRedirect)
            localStorage.setItem(storageKey, urlRedirect)
        } else {
            const persisted = localStorage.getItem(storageKey)
            if (persisted) setRedirectUri(persisted)
        }
    }, [projectId, searchParams])

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const res = await axios.get(`${API_URL}/projects/${projectId}/auth/hosted/config`)
                setConfig(res.data)

                if (!res.data.hosted_ui.enabled) {
                    setError('This hosted auth page is currently disabled by the project administrator.')
                }
            } catch (err) {
                console.error(err)
                setError('Failed to load project authentication settings.')
            } finally {
                setLoading(false)
            }
        }

        if (projectId) {
            fetchConfig()

            // Check for OAuth callback in URL
            const code = searchParams.get('code')
            const state = searchParams.get('state')
            const provider = searchParams.get('provider')

            if (code && state) {
                handleSocialCallback(code, state, provider || '')
            }
        }
    }, [projectId, searchParams])

    const handleSocialCallback = async (code: string, state: string, provider: string) => {
        setLoading(true)
        setError(null)
        try {
            const res = await axios.post(`${API_URL}/projects/${projectId}/oauth/callback`, {
                code,
                state,
                provider
            })

            if (res.data.accessToken) {
                const targetRedirect = res.data.redirectUri || redirectUri

                if (targetRedirect) {
                    setSuccess('Authentication successful! Redirecting...')
                    const finalUrl = new URL(targetRedirect)
                    finalUrl.searchParams.set('accessToken', res.data.accessToken)
                    setTimeout(() => {
                        window.location.href = finalUrl.toString()
                    }, 1500)
                } else {
                    setSuccess('Social login successful!')
                }
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Social authentication failed.')
        } finally {
            setLoading(false)
        }
    }

    const handleSocialLogin = async (provider: string) => {
        setError(null)
        try {
            // Restore provider-specific URL to match existing whitelists in Google/GitHub Console
            const staticCallbackUrl = `${window.location.origin}/hosted/${projectId}?provider=${provider}`

            const res = await axios.post(`${API_URL}/projects/${projectId}/oauth/initiate`, {
                provider,
                redirectUri: staticCallbackUrl,
                targetRedirectUri: redirectUri
            })

            if (res.data.authUrl) {
                window.location.href = res.data.authUrl
            }
        } catch (err: any) {
            setError(err.response?.data?.error || `Failed to initiate ${provider} login.`)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        // ... (rest of the handleSubmit remains same)
        setError(null)
        setSubmitting(true)

        try {
            if (mode === 'login') {
                const res = await axios.post(`${API_URL}/projects/${projectId}/auth/hosted/login`, {
                    email: formData.email,
                    password: formData.password,
                    redirect_uri: redirectUri
                })

                if (res.data.redirect_uri) {
                    setSuccess('Authentication successful! Redirecting...')
                    setTimeout(() => {
                        window.location.href = res.data.redirect_uri
                    }, 1500)
                }
            } else {
                // SignUp flow
                await axios.post(`${API_URL}/projects/${projectId}/auth/hosted/signup`, {
                    email: formData.email,
                    password: formData.password,
                    name: formData.name
                })

                // Auto-login to trigger redirect code flow
                const loginRes = await axios.post(`${API_URL}/projects/${projectId}/auth/hosted/login`, {
                    email: formData.email,
                    password: formData.password,
                    redirect_uri: redirectUri
                })

                if (loginRes.data.redirect_uri) {
                    setSuccess('Account created! Redirecting to application...')
                    setTimeout(() => {
                        window.location.href = loginRes.data.redirect_uri
                    }, 1500)
                } else {
                    setSuccess('Account created! You can now log in.')
                    setMode('login')
                }
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                <p className="text-[#444] text-sm animate-pulse">Initializing Secure Gateway...</p>
            </div>
        )
    }

    const branding = config?.branding || {}
    const primaryColor = branding.primary_color || '#000000'
    const accentColor = branding.accent_color || '#3b82f6'

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 selection:bg-blue-500 selection:text-white">
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
                <div
                    className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full blur-[120px]"
                    style={{ backgroundColor: `${accentColor}33` }}
                />
                <div
                    className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-full blur-[120px]"
                    style={{ backgroundColor: `${accentColor}22` }}
                />
            </div>

            <div className="w-full max-w-[420px] relative">
                {/* Branding Section */}
                <div className="flex flex-col items-center mb-5">
                    <div className="w-16 h-16 rounded-2xl bg-[#0a0a0a] border border-[#1a1a1a] flex items-center justify-center mb-2 shadow-2xl relative group overflow-hidden">
                        {branding.logo_url ? (
                            <img src={branding.logo_url} alt={config.name} className="w-10 h-10 object-contain" />
                        ) : (
                            <Shield className="w-8 h-8" style={{ color: accentColor }} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">{config?.name}</h1>

                </div>

                {/* Main Auth Card */}
                <div className="bg-[#050505] border border-[#1a1a1a] rounded-[24px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                    <div className="p-8 md:p-10">
                        {error ? (
                            <div className="mb-6 p-4 bg-red-500/5 border border-red-500/20 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />
                                <p className="text-xs text-red-500 font-medium leading-relaxed">{error}</p>
                            </div>
                        ) : success ? (
                            <div className="mb-6 p-4 bg-green-500/5 border border-green-500/20 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                                <p className="text-xs text-green-500 font-medium leading-relaxed">{success}</p>
                            </div>
                        ) : null}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {mode === 'signup' && (
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-black text-[#444] uppercase tracking-widest pl-1">Full Name</label>
                                    <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#444] group-focus-within:text-white transition-colors">
                                            <Shield className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            placeholder="John Doe"
                                            className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#333] focus:border-[#333] focus:ring-0 transition-all outline-none"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-black text-[#444] uppercase tracking-widest pl-1">Email Address</label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#444] group-focus-within:text-white transition-colors">
                                        <Mail className="w-4 h-4" />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        placeholder="name@example.com"
                                        className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#333] focus:border-[#333] focus:ring-0 transition-all outline-none"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between pl-1">
                                    <label className="text-[11px] font-black text-[#444] uppercase tracking-widest">Password</label>
                                    <button type="button" className="text-[10px] text-[#666] hover:text-white transition-colors font-bold">Forgot?</button>
                                </div>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#444] group-focus-within:text-white transition-colors">
                                        <Lock className="w-4 h-4" />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        placeholder="••••••••"
                                        className="w-full bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#333] focus:border-[#333] focus:ring-0 transition-all outline-none"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting || !!success}
                                className="w-full relative group overflow-hidden rounded-xl py-4 transition-all disabled:opacity-50"
                                style={{ backgroundColor: accentColor }}
                            >
                                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="flex items-center justify-center gap-2 relative z-10 text-white font-bold text-sm">
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === 'login' ? 'Sign In' : 'Create Account'}
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </div>
                            </button>
                        </form>

                        <div className="mt-8 pt-8 border-t border-[#1a1a1a] flex flex-col items-center gap-4">
                            {(() => {
                                const providers = config?.hosted_ui?.oauth_providers || {}
                                const activeProviders = ALL_PROVIDERS.filter(p => providers[p.id])

                                if (activeProviders.length === 0) return null;

                                return (
                                    <div className="w-full space-y-4 mb-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                                        <div className="relative flex items-center justify-center">
                                            <div className="absolute inset-0 flex items-center">
                                                <div className="w-full border-t border-[#1a1a1a]"></div>
                                            </div>
                                            <div className="relative px-4 bg-[#050505] text-[10px] font-black text-[#333] uppercase tracking-[0.2em]">
                                                or
                                            </div>
                                        </div>

                                        <div className={cn(
                                            "grid gap-3",
                                            activeProviders.length > 2 ? "grid-cols-2" : "grid-cols-1"
                                        )}>
                                            {activeProviders.map((p) => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    onClick={() => handleSocialLogin(p.id)}
                                                    className={cn(
                                                        "flex items-center justify-center gap-3 py-3.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98]",
                                                        p.id === 'google'
                                                            ? "bg-white border border-white text-black hover:bg-neutral-200"
                                                            : "bg-[#0a0a0a] border border-[#1a1a1a] text-white hover:bg-[#111]"
                                                    )}
                                                >
                                                    {p.icon}
                                                    {activeProviders.length > 2 ? p.name : `Continue with ${p.name}`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })()}

                            <p className="text-[11px] text-[#444] font-medium tracking-tight">
                                {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
                                <button
                                    onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                                    className="ml-1.5 text-white font-bold hover:underline"
                                >
                                    {mode === 'login' ? 'Sign up' : 'Sign in'}
                                </button>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer / Safety Info */}
                <div className="mt-8 flex flex-col items-center">
                    <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/5 rounded-full">
                        <span className="text-[10px] font-bold text-[#666]">SECURED BY</span>
                        <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                            <span className="text-[10px] font-black tracking-tighter text-white">SPAK</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
