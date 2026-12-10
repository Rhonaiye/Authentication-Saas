'use client'

import React, { useState } from 'react'
import { Copy, Check, ChevronDown, ChevronRight, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EndpointDoc {
    method: 'GET' | 'POST' | 'DELETE' | 'PUT' | 'PATCH'
    path: string
    description: string
    auth: 'api-key' | 'none' | 'user-jwt'
    category: string
    body?: Record<string, string>
    response?: string
    curl?: string
    fetchExample?: string
    crossLinks?: { label: string; href: string }[]
}

const METHOD_COLORS: Record<string, string> = {
    GET: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
    POST: 'bg-green-500/15 text-green-400 border-green-500/20',
    DELETE: 'bg-red-500/15 text-red-400 border-red-500/20',
    PUT: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
    PATCH: 'bg-orange-500/15 text-orange-400 border-orange-500/20',
}

const AUTH_BADGE: Record<string, string> = {
    'api-key': 'bg-purple-500/10 text-purple-300 border-purple-500/20',
    'none': 'bg-gray-500/10 text-gray-400 border-gray-500/20',
    'user-jwt': 'bg-yellow-500/10 text-yellow-300 border-yellow-500/20',
}

const AUTH_LABEL: Record<string, string> = {
    'api-key': 'API Key',
    'none': 'Public',
    'user-jwt': 'User JWT',
}

const buildEndpoints = (projectId: string, apiBase: string): EndpointDoc[] => [
    // ── Core Auth ──
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/signup`,
        description: 'Register a new user in the project database.',
        auth: 'api-key', category: 'Core Auth',
        body: { name: 'string', email: 'string', password: 'string', role: '"member" | "viewer" | "editor" (optional)' },
        response: '{ accessToken, refreshToken, user }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/signup \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"name":"Alice","email":"alice@example.com","password":"P@ssw0rd!"}'`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ name: 'Alice', email: 'alice@example.com', password: 'P@ssw0rd!' })
})
const { accessToken, user } = await res.json()`,
        crossLinks: [{ label: 'Configure Password Policy →', href: '/authentication/security' }]
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/login`,
        description: 'Authenticate a user. Returns access & refresh tokens. Supports 2FA challenge.',
        auth: 'api-key', category: 'Core Auth',
        body: { email: 'string', password: 'string', otp: 'string (optional, for 2FA)', backup_code: 'string (optional)' },
        response: '{ accessToken, refreshToken, user, session } or { requiresOtp: true, tempToken }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/login \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"email":"alice@example.com","password":"P@ssw0rd!"}'`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ email: 'alice@example.com', password: 'P@ssw0rd!' })
})
const { accessToken, refreshToken, user } = await res.json()`,
        crossLinks: [
            { label: 'Manage Sessions →', href: '/authentication/sessions' },
            { label: 'Enable 2FA →', href: '/authentication/security' }
        ]
    },
    {
        method: 'GET', path: `/api/projects/${projectId}/auth/me`,
        description: 'Get the current authenticated user\'s profile.',
        auth: 'user-jwt', category: 'Core Auth',
        response: '{ user: { id, name, email, role, is_verified, two_factor_enabled, last_login } }',
        curl: `curl ${apiBase}/api/projects/${projectId}/auth/me \\
  -H "Authorization: Bearer USER_ACCESS_TOKEN"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/me', {
  headers: { 'Authorization': 'Bearer ' + accessToken }
})
const { user } = await res.json()`,
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/forgot-password`,
        description: 'Send a password reset email to the user.',
        auth: 'api-key', category: 'Core Auth',
        body: { email: 'string' },
        response: '{ message: "Password reset email sent" }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/forgot-password \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"email":"alice@example.com"}'`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/forgot-password', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ email: 'alice@example.com' })
})`,
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/reset-password`,
        description: 'Reset a user\'s password using the token received by email.',
        auth: 'api-key', category: 'Core Auth',
        body: { token: 'string', password: 'string' },
        response: '{ message: "Password reset successfully" }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/reset-password \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"token":"RESET_TOKEN","password":"NewP@ss1"}'`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/reset-password', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ token: 'RESET_TOKEN', password: 'NewP@ss1' })
})`,
    },

    // ── OAuth ──
    {
        method: 'POST', path: `/api/projects/${projectId}/oauth/initiate`,
        description: 'Start an OAuth flow. Returns the redirect URL to send the user to.',
        auth: 'none', category: 'OAuth',
        body: {
            provider: '"google" | "github" | "microsoft" | "discord" | "slack" | "linkedin" | "apple" | "twitter" | "facebook" | "twitch" | "gitlab"',
            redirectUri: 'string (your callback URL)',
            targetRedirectUri: 'string (optional, final destination after auth)'
        },
        response: '{ authUrl: string, state: string }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/oauth/initiate \\
  -H "Content-Type: application/json" \\
  -d '{"provider":"google","redirectUri":"https://yourapp.com/auth/callback"}'`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/oauth/initiate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ provider: 'google', redirectUri: 'https://yourapp.com/auth/callback' })
})
const { authUrl } = await res.json()
window.location.href = authUrl // Redirect user`,
        crossLinks: [{ label: 'Configure OAuth Providers →', href: '/authentication/oauth' }]
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/oauth/callback`,
        description: 'Exchange the OAuth authorization code for tokens. Call this from your server-side callback handler.',
        auth: 'none', category: 'OAuth',
        body: { code: 'string', state: 'string', provider: 'string (optional, derived from state)' },
        response: '{ accessToken, refreshToken, user: { id, email, name, role, avatar_url, provider }, redirectUri }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/oauth/callback \\
  -H "Content-Type: application/json" \\
  -d '{"code":"AUTHORIZATION_CODE","state":"STATE_STRING"}'`,
        fetchExample: `// On your callback page:
const params = new URLSearchParams(window.location.search)
const res = await fetch('${apiBase}/api/projects/${projectId}/oauth/callback', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: params.get('code'), state: params.get('state') })
})
const { accessToken, user } = await res.json()
`,
    },
    {
        method: 'GET', path: `/api/projects/${projectId}/oauth/providers`,
        description: 'List all available OAuth providers and their configured/enabled status.',
        auth: 'api-key', category: 'OAuth',
        response: '{ providers: [{ key, displayName, is_configured, is_enabled, defaultScopes }] }',
        curl: `curl ${apiBase}/api/projects/${projectId}/oauth/providers \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/oauth/providers', {
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})
const { providers } = await res.json()`,
    },

    // ── Magic Link ──
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/magic-link/request`,
        description: 'Send a passwordless magic link to the user\'s email.',
        auth: 'api-key', category: 'Magic Link',
        body: { email: 'string' },
        response: '{ message: "If this email exists, a magic link has been sent." }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/magic-link/request \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"email":"alice@example.com"}'`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/magic-link/request', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ email: 'alice@example.com' })
})`,
        crossLinks: [{ label: 'Configure SMTP →', href: '/project-settings' }]
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/magic-link/verify`,
        description: 'Verify the magic link token and return access tokens.',
        auth: 'api-key', category: 'Magic Link',
        body: { token: 'string' },
        response: '{ accessToken, refreshToken, user }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/magic-link/verify \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"token":"MAGIC_LINK_TOKEN"}'`,
        fetchExample: `const token = new URLSearchParams(window.location.search).get('token')
const res = await fetch('${apiBase}/api/projects/${projectId}/auth/magic-link/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_API_KEY' },
  body: JSON.stringify({ token })
})
const { accessToken } = await res.json()`,
    },

    // ── 2FA ──
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/2fa/setup`,
        description: 'Initiate TOTP 2FA setup. Returns a QR code and backup codes.',
        auth: 'user-jwt', category: 'Two-Factor Auth',
        response: '{ qrCode, secret, backupCodes, manualEntryKey }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/2fa/setup \\
  -H "Authorization: Bearer USER_ACCESS_TOKEN"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/2fa/setup', {
  method: 'POST',
  headers: { 'Authorization': 'Bearer ' + accessToken }
})
const { qrCode, backupCodes } = await res.json()
// Display qrCode as an <img src={qrCode} />`,
        crossLinks: [{ label: 'Session settings →', href: '/authentication/sessions' }]
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/2fa/confirm`,
        description: 'Confirm 2FA setup by verifying the first TOTP code.',
        auth: 'user-jwt', category: 'Two-Factor Auth',
        body: { token: 'string (6-digit TOTP)' },
        response: '{ message: "2FA enabled successfully" }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/2fa/confirm \\
  -H "Authorization: Bearer USER_ACCESS_TOKEN" \\
  -d '{"token":"123456"}'`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/2fa/confirm', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken },
  body: JSON.stringify({ token: '123456' })
})`,
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/2fa/disable`,
        description: 'Disable 2FA. Requires password confirmation for security.',
        auth: 'user-jwt', category: 'Two-Factor Auth',
        body: { password: 'string' },
        response: '{ message: "2FA disabled successfully" }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/2fa/disable \\
  -H "Authorization: Bearer USER_ACCESS_TOKEN" \\
  -d '{"password":"CurrentPassword"}'`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/2fa/disable', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken },
  body: JSON.stringify({ password: 'CurrentPassword' })
})`,
    },

    // ── Sessions ──
    {
        method: 'GET', path: `/api/projects/${projectId}/auth/sessions`,
        description: 'List all active sessions for a user or project.',
        auth: 'api-key', category: 'Sessions',
        response: '{ sessions: [{ id, device, ip, last_active, created_at, is_trusted }] }',
        curl: `curl ${apiBase}/api/projects/${projectId}/auth/sessions \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/sessions', {
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})
const { sessions } = await res.json()`,
        crossLinks: [{ label: 'Directory (manage users) →', href: '/authentication/directory' }]
    },
    {
        method: 'DELETE', path: `/api/projects/${projectId}/auth/sessions/:sessionId`,
        description: 'Revoke a specific session immediately.',
        auth: 'api-key', category: 'Sessions',
        response: '{ message: "Session revoked" }',
        curl: `curl -X DELETE ${apiBase}/api/projects/${projectId}/auth/sessions/SESSION_ID \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/sessions/SESSION_ID', {
  method: 'DELETE',
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})`,
    },
    {
        method: 'DELETE', path: `/api/projects/${projectId}/auth/sessions`,
        description: 'Revoke ALL active sessions for all users in the project.',
        auth: 'api-key', category: 'Sessions',
        response: '{ message: "All sessions revoked" }',
        curl: `curl -X DELETE ${apiBase}/api/projects/${projectId}/auth/sessions \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/sessions', {
  method: 'DELETE',
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})`,
    },

    // ── Edge / JWKS ──
    {
        method: 'GET', path: `/api/projects/${projectId}/auth/.well-known/jwks.json`,
        description: 'Public key set for stateless JWT verification at the edge. Cache-Control: 1 hour. Use this in Cloudflare Workers or Vercel Edge Functions to verify tokens without hitting CloudSpak servers.',
        auth: 'none', category: 'Edge & JWKS',
        response: '{ keys: [{ kty, kid, alg, use }], project_id, issuer }',
        curl: `curl ${apiBase}/api/projects/${projectId}/auth/.well-known/jwks.json`,
        fetchExample: `// Edge Function / Cloudflare Worker
const jwks = await fetch('${apiBase}/api/projects/${projectId}/auth/.well-known/jwks.json', {
  cf: { cacheTtl: 3600, cacheEverything: true } // Cache for 1 hour at edge
}).then(r => r.json())`,
    },

    // ── Security ──
    {
        method: 'GET', path: `/api/projects/${projectId}/auth/suspicious-activity`,
        description: 'List flagged suspicious login events (new device logins, account lockouts).',
        auth: 'api-key', category: 'Security',
        response: '{ activities: [{ type, email, ip, device, severity, created_at }] }',
        curl: `curl ${apiBase}/api/projects/${projectId}/auth/suspicious-activity \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/suspicious-activity', {
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})
const { activities } = await res.json()`,
        crossLinks: [{ label: 'Security settings →', href: '/authentication/security' }]
    },
    {
        method: 'POST', path: `/api/projects/${projectId}/auth/users/:userId/unlock`,
        description: 'Manually unlock a user account that was locked due to too many failed login attempts.',
        auth: 'api-key', category: 'Security',
        response: '{ message: "User unlocked" }',
        curl: `curl -X POST ${apiBase}/api/projects/${projectId}/auth/users/USER_ID/unlock \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `await fetch('${apiBase}/api/projects/${projectId}/auth/users/USER_ID/unlock', {
  method: 'POST',
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})`,
        crossLinks: [{ label: 'Configure lockout policy →', href: '/authentication/security' }]
    },

    // ── Auth Stats ──
    {
        method: 'GET', path: `/api/projects/${projectId}/auth/stats`,
        description: 'Returns auth usage metrics: total users, monthly active users (MAU), MAU limit, active sessions, and new signups this month.',
        auth: 'api-key', category: 'Analytics',
        response: '{ total_users, monthly_active_users, max_monthly_active_users, mau_percentage, active_sessions, new_users_this_month }',
        curl: `curl ${apiBase}/api/projects/${projectId}/auth/stats \\
  -H "x-api-key: YOUR_API_KEY"`,
        fetchExample: `const res = await fetch('${apiBase}/api/projects/${projectId}/auth/stats', {
  headers: { 'x-api-key': 'YOUR_API_KEY' }
})
const stats = await res.json()`,
    },
]

interface CopyButtonProps { text: string }
const CopyButton = ({ text }: CopyButtonProps) => {
    const [copied, setCopied] = useState(false)
    const copy = async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
    }
    return (
        <button
            onClick={copy}
            className="shrink-0 p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-all"
        >
            {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
        </button>
    )
}

interface EndpointCardProps { endpoint: EndpointDoc; defaultOpen?: boolean }
const EndpointCard = ({ endpoint, defaultOpen = false }: EndpointCardProps) => {
    const [open, setOpen] = useState(defaultOpen)
    const [tab, setTab] = useState<'curl' | 'fetch'>('curl')

    const codeContent = tab === 'curl' ? endpoint.curl : endpoint.fetchExample

    return (
        <div className="bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden transition-all">
            <button
                onClick={() => setOpen(o => !o)}
                className="w-full p-4 flex items-center gap-3 hover:bg-white/[0.02] transition-colors text-left"
            >
                <span className={cn('text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border shrink-0', METHOD_COLORS[endpoint.method])}>
                    {endpoint.method}
                </span>
                <span className="font-mono text-xs text-gray-300 truncate flex-1">
                    {endpoint.path.replace(`/api/projects/${'{projectId}'}`, '/api/projects/[id]')}
                </span>
                <span className={cn('hidden sm:block text-[10px] font-semibold px-2 py-0.5 rounded border shrink-0', AUTH_BADGE[endpoint.auth])}>
                    {AUTH_LABEL[endpoint.auth]}
                </span>
                {open ? <ChevronDown className="w-4 h-4 text-gray-600 shrink-0" /> : <ChevronRight className="w-4 h-4 text-gray-600 shrink-0" />}
            </button>

            {open && (
                <div className="border-t border-gray-800 p-4 space-y-4">
                    <p className="text-xs text-gray-400">{endpoint.description}</p>

                    {endpoint.body && (
                        <div>
                            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">Request Body</p>
                            <div className="bg-black rounded-xl p-3 border border-gray-800 text-[11px] font-mono space-y-0.5">
                                {Object.entries(endpoint.body).map(([k, v]) => (
                                    <div key={k} className="flex gap-2">
                                        <span className="text-blue-400 shrink-0">{k}</span>
                                        <span className="text-gray-600">:</span>
                                        <span className="text-gray-400">{v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {endpoint.response && (
                        <div>
                            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">Response</p>
                            <div className="bg-black rounded-xl p-3 border border-gray-800 text-[11px] font-mono text-green-400">
                                {endpoint.response}
                            </div>
                        </div>
                    )}

                    {(endpoint.curl || endpoint.fetchExample) && (
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex rounded-lg overflow-hidden border border-gray-800">
                                    {endpoint.curl && (
                                        <button
                                            onClick={() => setTab('curl')}
                                            className={cn('text-[10px] font-bold px-3 py-1.5 transition-colors', tab === 'curl' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:text-gray-400')}
                                        >
                                            cURL
                                        </button>
                                    )}
                                    {endpoint.fetchExample && (
                                        <button
                                            onClick={() => setTab('fetch')}
                                            className={cn('text-[10px] font-bold px-3 py-1.5 transition-colors', tab === 'fetch' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:text-gray-400')}
                                        >
                                            fetch()
                                        </button>
                                    )}
                                </div>
                                {codeContent && <CopyButton text={codeContent} />}
                            </div>
                            <pre className="bg-black rounded-xl p-3 border border-gray-800 text-[11px] font-mono text-gray-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                                {codeContent}
                            </pre>
                        </div>
                    )}

                    {endpoint.crossLinks && endpoint.crossLinks.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {endpoint.crossLinks.map(link => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
                                >
                                    {link.label}
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

const CATEGORIES = ['Core Auth', 'OAuth', 'Magic Link', 'Two-Factor Auth', 'Sessions', 'Edge & JWKS', 'Security', 'Analytics']

interface ApiReferenceSectionProps {
    projectId: string
    apiBase?: string
}

const ApiReferenceSection = ({ projectId, apiBase = '' }: ApiReferenceSectionProps) => {
    const [activeCategory, setActiveCategory] = useState<string>('Core Auth')
    const endpoints = buildEndpoints(projectId, apiBase)
    const filtered = endpoints.filter(e => e.category === activeCategory)

    return (
        <div className="space-y-6 max-w-5xl animate-in fade-in duration-500">
            <div className="space-y-1">
                <h3 className="text-lg font-bold">API Reference</h3>
                <p className="text-xs text-gray-500">
                    Every authentication endpoint, documented with live examples personalized to your project.
                    {" → "}
                    <a href="/authentication/sdk-guide" className="text-blue-400 hover:underline">View SDK Guide</a>
                </p>
            </div>

            {/* Category tabs */}
            <div className="flex flex-wrap gap-2">
                {CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={cn(
                            "text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border transition-all",
                            activeCategory === cat
                                ? "bg-white text-black border-white"
                                : "bg-transparent text-gray-500 border-gray-800 hover:border-gray-600 hover:text-gray-300"
                        )}
                    >
                        {cat}
                        <span className={cn(
                            "ml-1.5 px-1.5 py-0.5 rounded-full text-[9px]",
                            activeCategory === cat ? "bg-black/20 text-black" : "bg-gray-800 text-gray-500"
                        )}>
                            {endpoints.filter(e => e.category === cat).length}
                        </span>
                    </button>
                ))}
            </div>

            {/* Endpoint cards */}
            <div className="space-y-3">
                {filtered.map((ep) => (
                    <EndpointCard key={ep.method + ep.path} endpoint={ep} />
                ))}
            </div>

            <p className="text-[11px] text-gray-700 pt-2">
                Base URL: <code className="font-mono">{apiBase || 'https://api.cloudspak.dev'}</code>
                {" | Auth: pass API Key via "}
                <code className="font-mono">x-api-key</code>
                {" header | "}
                <a href="/authentication/security" className="text-blue-400 hover:underline">Security settings →</a>
            </p>
        </div>
    )
}

export default ApiReferenceSection
