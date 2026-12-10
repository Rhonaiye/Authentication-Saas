'use client'

import React, { useState, useEffect } from 'react'
import {
    Terminal,
    Copy,
    Check,
    Globe,
    Lock,
    Zap,
    Webhook,
    Code2,
    Database,
    List,
    ChevronRight,
    Server,
    Key
} from 'lucide-react'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const CodeBlock = ({ code, language = 'bash', title }: { code: string, language?: string, title?: string }) => {
    const [copied, setCopied] = useState(false)

    const handleCopy = () => {
        navigator.clipboard.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="bg-[#050505] border border-white/10 rounded-xl overflow-hidden my-4 relative group">
            {title ? (
                <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border-b border-white/10">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#888]">{title}</span>
                    <button onClick={handleCopy} className="text-[#666] hover:text-white transition-colors">
                        {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                </div>
            ) : (
                <div className="absolute right-3 top-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={handleCopy} className="p-1.5 text-[#666] bg-[#111]/80 backdrop-blur border border-white/10 rounded-md hover:text-white transition-colors">
                        {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                </div>
            )}
            <div className="p-5 overflow-x-auto">
                <pre className="text-[12px] font-mono text-[#00f0ff] leading-relaxed whitespace-pre-wrap">
                    {code}
                </pre>
            </div>
        </div>
    )
}

const MethodBadge = ({ method }: { method: string }) => {
    const colors: Record<string, string> = {
        GET: 'bg-green-500/10 text-green-400 border-green-500/20',
        POST: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        PUT: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
        DELETE: 'bg-red-500/10 text-red-400 border-red-500/20',
        PATCH: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    }

    return (
        <span className={cn(
            "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border",
            colors[method] || 'bg-gray-500/10 text-gray-400 border-gray-500/20'
        )}>
            {method}
        </span>
    )
}

export default function DocsPage() {
    const [activeSection, setActiveSection] = useState('getting-started')

    useEffect(() => {
        const handleScroll = () => {
            const sections = document.querySelectorAll('section[id]')
            let current = 'getting-started'

            sections.forEach((section) => {
                const sectionTop = (section as HTMLElement).offsetTop
                if (window.scrollY >= sectionTop - 120) {
                    current = section.getAttribute('id') || 'getting-started'
                }
            })

            setActiveSection(current)
        }

        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const scrollTo = (id: string) => {
        const el = document.getElementById(id)
        if (el) {
            window.scrollTo({
                top: el.offsetTop - 100,
                behavior: 'smooth'
            })
        }
    }

    const navItems = [
        { id: 'getting-started', label: 'Getting Started', icon: Globe },
        { id: 'authentication', label: 'Authentication', icon: Lock },
        { id: 'realtime-engine', label: 'Realtime Engine', icon: Zap },
        { id: 'webhooks', label: 'Webhooks', icon: Webhook },
        { id: 'edge-functions', label: 'Edge Functions', icon: Code2 },
        { id: 'api-explorer', label: 'API Explorer', icon: Database },
        { id: 'endpoint-reference', label: 'Endpoint Reference', icon: List },
    ]

    return (
        <div className="min-h-screen bg-[#020202] text-[#ececec] font-sans selection:bg-blue-500/30 selection:text-white pt-24 pb-32">
            <div className="fixed inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

            <div className="max-w-[1400px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 relative z-10">

                {/* Sidebar Navigation */}
                <aside className="hidden lg:block lg:col-span-3">
                    <div className="sticky top-28 space-y-8">
                        <div>
                            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#888] mb-4 flex items-center gap-2">
                                <Terminal className="w-4 h-4" /> CloudSpak v1.0
                            </h3>
                            <nav className="space-y-1">
                                {navItems.map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => scrollTo(item.id)}
                                        className={cn(
                                            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all text-left",
                                            activeSection === item.id
                                                ? "bg-white/10 text-white"
                                                : "text-[#666] hover:text-[#ccc] hover:bg-white/5"
                                        )}
                                    >
                                        <item.icon className={cn("w-4 h-4", activeSection === item.id ? "text-blue-400" : "text-[#444]")} />
                                        {item.label}
                                    </button>
                                ))}
                            </nav>
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="lg:col-span-9 space-y-24">

                    {/* Header */}
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
                            Official Documentation
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-white">
                            Developer Reference
                        </h1>
                        <p className="text-lg text-[#888] max-w-2xl leading-relaxed">
                            Everything you need to build, scale, and integrate with the CloudSpak platform. From real-time engines to edge functions and dynamic API generation.
                        </p>
                    </div>

                    <div className="h-px bg-white/10 w-full" />

                    {/* Sections */}
                    <div className="space-y-32">

                        {/* 1. Getting Started */}
                        <section id="getting-started" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                                    <Globe className="w-6 h-6 text-white" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Getting Started</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                To begin making API requests, you will need your Project API Key and your Project ID. You can find these in the <span className="text-white font-medium">Console &gt; API Explorer</span> or <span className="text-white font-medium">Project Settings</span>.
                            </p>

                            <div className="space-y-4">
                                <h3 className="text-xl font-semibold text-white">Base URL</h3>
                                <p className="text-[#888] text-sm">All API requests route through the following base URL, namespaced by your Project ID:</p>
                                <CodeBlock
                                    title="Endpoint Sandbox"
                                    code="https://api.cloudspak.com/api/projects/{PROJECT_ID}"
                                />
                            </div>

                            <div className="space-y-4 pt-4">
                                <h3 className="text-xl font-semibold text-white">Authentication Headers</h3>
                                <p className="text-[#888] text-sm">Pass your Project API key in the Authorization header as a Bearer token.</p>
                                <CodeBlock
                                    title="cURL Request Example"
                                    code={`curl -X GET https://api.cloudspak.com/api/projects/YOUR_PROJECT_ID/resources \\
  -H "Authorization: Bearer YOUR_PROJECT_API_KEY"`}
                                />
                            </div>
                        </section>

                        {/* 2. Authentication */}
                        <section id="authentication" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                    <Lock className="w-6 h-6 text-blue-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Authentication</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                CloudSpak provides a complete identity layer for your application, including traditional Email/Password, Magic Links, 11+ OAuth Social Providers, and Two-Factor Authentication (2FA).
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                                    <h4 className="text-lg font-bold text-white flex items-center gap-2">Hosted UI <span className="px-2 py-0.5 rounded bg-green-500/20 text-green-400 text-[10px] font-bold uppercase">No Code</span></h4>
                                    <p className="text-sm text-[#888] leading-relaxed">
                                        The fastest way to get started. Redirect your users to our fully-managed, customizable login portal. We handle the UI, flows, and security.
                                    </p>
                                    <CodeBlock code={`window.location.href = "https://cloudspak.com/hosted/YOUR_PROJECT_ID"`} language="javascript" />
                                </div>
                                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                                    <h4 className="text-lg font-bold text-white flex items-center gap-2">Headless API <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-bold uppercase">Pro</span></h4>
                                    <p className="text-sm text-[#888] leading-relaxed">
                                        Build your own login forms completely from scratch and call our endpoints. Gives you 100% control over the user experience.
                                    </p>
                                    <CodeBlock code={`POST /auth/login\n{\n  "email": "user@example.com",\n  "password": "secure123"\n}`} />
                                </div>
                            </div>

                            <div className="space-y-4 pt-8">
                                <h3 className="text-xl font-semibold text-white">OAuth Providers</h3>
                                <p className="text-[#888] text-sm">
                                    We support single-click configuration for: Google, GitHub, Microsoft, Discord, Slack, Apple, LinkedIn, Facebook, Twitter/X, GitLab, and Twitch.
                                </p>
                                <div className="p-6 rounded-2xl bg-[#050505] border border-white/10">
                                    <p className="text-sm text-[#888] mb-4">To initiate an OAuth sign-in flow via the API, redirect your user to:</p>
                                    <CodeBlock code={`https://api.cloudspak.com/api/projects/{PROJECT_ID}/oauth/initiate?provider=google&redirect_uri=https://yourapp.com/callback`} />
                                </div>
                            </div>
                        </section>

                        {/* 3. Realtime Engine */}
                        <section id="realtime-engine" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                                    <Zap className="w-6 h-6 text-yellow-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Realtime Engine</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                The realtime engine provides scalable WebSocket infrastructure for live chat, collaborative editing, multi-player games, and realtime analytics. It integrates natively with Socket.IO.
                            </p>

                            <div className="space-y-4 pt-4">
                                <h3 className="text-xl font-semibold text-white">Client-side Connection</h3>
                                <p className="text-[#888] text-sm">Connect using the standard <code className="text-white bg-white/10 px-1 py-0.5 rounded">socket.io-client</code> library.</p>
                                <CodeBlock
                                    title="JavaScript / TypeScript"
                                    code={`import { io } from 'socket.io-client';

const socket = io('https://api.cloudspak.com', {
  auth: {
    token: 'YOUR_AUTH_TOKEN_OR_SESSION_JWT',
    projectId: 'YOUR_PROJECT_ID'
  },
  transports: ['websocket']
});

socket.on('connect', () => {
  console.log('Connected!');
  
  // Subscribe to a specific channel
  socket.emit('subscribe:channel', { channel: 'global-chat' });
});

// Listen for incoming messages on that channel
socket.on('message:received', (data) => {
  console.log('New message:', data);
});`}
                                />
                            </div>

                            <div className="space-y-4 pt-4">
                                <h3 className="text-xl font-semibold text-white">Publishing via REST</h3>
                                <p className="text-[#888] text-sm">You can trigger real-time events from your server/backend via a simple REST API call. The engine will instantly broadcast this to all subscribed WebSocket clients.</p>
                                <CodeBlock
                                    title="POST /realtime/publish"
                                    code={`curl -X POST https://api.cloudspak.com/api/projects/YOUR_PROJECT_ID/realtime/publish \\
  -H "Authorization: Bearer YOUR_PROJECT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "channel": "global-chat",
    "event": "new_message",
    "data": { "text": "Hello world!", "user": "System" }
  }'`}
                                />
                            </div>
                        </section>

                        {/* 4. Webhooks */}
                        <section id="webhooks" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
                                    <Webhook className="w-6 h-6 text-purple-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Webhooks</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                Webhooks allow you to build event-driven integrations. CloudSpak will send HTTP POST requests to your specified URLs whenever events (like user signups or data modifications) occur.
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                                <div className="space-y-4">
                                    <h3 className="text-lg font-bold text-white">Example Payload</h3>
                                    <p className="text-sm text-[#888]">Data sent to your endpoint.</p>
                                    <CodeBlock code={`{
  "event": "auth.login",
  "resource": "user",
  "data": {
    "userId": "6999...",
    "email": "user@example.com"
  },
  "timestamp": "2026-02-24T...",
  "delivery_id": "dl_987..."
}`} />
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-lg font-bold text-white">Verifying Signatures</h3>
                                    <p className="text-sm text-[#888]">Validate the <code className="text-white">X-SpakCloud-Signature</code> header.</p>
                                    <CodeBlock code={`const crypto = require('crypto');

const signature = req.headers['x-spakcloud-signature'];
const hash = crypto
  .createHmac('sha256', process.env.WEBHOOK_SECRET)
  .update(JSON.stringify(req.body))
  .digest('hex');

if (\`sha256=\${hash}\` === signature) {
  // Valid!
}`} language="javascript" />
                                </div>
                            </div>
                        </section>

                        {/* 5. Edge Functions */}
                        <section id="edge-functions" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/20">
                                    <Code2 className="w-6 h-6 text-orange-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Edge Functions</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                Write and deploy custom TypeScript/JavaScript serverless logic that executes globally at the edge. Perfect for custom API endpoints, data transformations, or connecting to external APIs.
                            </p>

                            <div className="space-y-4 pt-4">
                                <h3 className="text-xl font-semibold text-white">Function Signature</h3>
                                <p className="text-[#888] text-sm">Every function exports a default async method receiving the request context.</p>
                                <CodeBlock
                                    title="TypeScript"
                                    code={`export default async function(request, env, context) {
  // \`request\` contains the HTTP request (body, headers, query)
  // \`env\` contains your securely stored environment variables
  
  const { name } = request.body || { name: 'World' };
  
  // Custom logic or external API calls here...
  
  return { 
    status: 200, 
    data: { message: \`Hello, \${name}!\` } 
  };
}`}
                                />
                            </div>

                            <p className="text-[#888] text-sm mt-4">
                                You can manually trigger an edge function by making a <code className="text-white">POST</code> request to its unique deployment URL: <code className="bg-white/10 text-white px-1 py-0.5 rounded">/api/projects/PROJECT_ID/functions/invoke/FUNCTION_ID</code>
                            </p>
                        </section>

                        {/* 6. API Explorer */}
                        <section id="api-explorer" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                                    <Database className="w-6 h-6 text-cyan-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">API Explorer & Resources</h2>
                            </div>

                            <p className="text-[#888] leading-relaxed">
                                The schema built in the Database Designer automatically generates fully documented REST API endpoints. You can test these instantly in the Console's API Explorer.
                            </p>

                            <div className="p-6 rounded-2xl bg-[#050505] border border-white/10 mt-6 space-y-4">
                                <h3 className="text-lg font-bold text-white">Dynamic CRUD</h3>
                                <p className="text-sm text-[#888]">If you create a resource called <code className="text-white">posts</code>, the system instantly generates:</p>
                                <div className="space-y-3 mt-4">
                                    <div className="flex items-center gap-4 text-sm font-mono"><MethodBadge method="GET" /> <span className="text-[#888]">/resources/posts</span></div>
                                    <div className="flex items-center gap-4 text-sm font-mono"><MethodBadge method="POST" /> <span className="text-[#888]">/resources/posts</span></div>
                                    <div className="flex items-center gap-4 text-sm font-mono"><MethodBadge method="GET" /> <span className="text-[#888]">/resources/posts/:id</span></div>
                                    <div className="flex items-center gap-4 text-sm font-mono"><MethodBadge method="PUT" /> <span className="text-[#888]">/resources/posts/:id</span></div>
                                    <div className="flex items-center gap-4 text-sm font-mono"><MethodBadge method="DELETE" /> <span className="text-[#888]">/resources/posts/:id</span></div>
                                </div>
                            </div>

                            <p className="text-[#888] text-sm mt-4">
                                You also have access to <strong>Template Models</strong> built-in, allowing you to instantly deploy pre-filled catalogs such as Countries, Currencies, Standard Industry Codes, and more, immediately accessible over API.
                            </p>
                        </section>

                        {/* 7. Endpoint Reference */}
                        <section id="endpoint-reference" className="space-y-6 scroll-mt-28">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20">
                                    <List className="w-6 h-6 text-pink-400" />
                                </div>
                                <h2 className="text-3xl font-bold text-white tracking-tight">Endpoint Cheat Sheet</h2>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead>
                                        <tr className="border-b border-white/10">
                                            <th className="py-4 px-4 font-bold text-[#888] uppercase tracking-wider text-[11px]">Method</th>
                                            <th className="py-4 px-4 font-bold text-[#888] uppercase tracking-wider text-[11px]">Endpoint path</th>
                                            <th className="py-4 px-4 font-bold text-[#888] uppercase tracking-wider text-[11px]">Description</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="POST" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/auth/register</td>
                                            <td className="py-4 px-4 text-[#888]">Create a new application user</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="POST" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/auth/login</td>
                                            <td className="py-4 px-4 text-[#888]">Authenticate user, returns JWT & Session</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="POST" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/auth/logout</td>
                                            <td className="py-4 px-4 text-[#888]">Invalidates active session</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="GET" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/auth/me</td>
                                            <td className="py-4 px-4 text-[#888]">Return current verified user profile</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="POST" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/realtime/publish</td>
                                            <td className="py-4 px-4 text-[#888]">Broadcast a WS payload dynamically</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="POST" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/functions/invoke/:id</td>
                                            <td className="py-4 px-4 text-[#888]">Trigger a deployed Edge Function</td>
                                        </tr>
                                        <tr className="hover:bg-white/[0.02]">
                                            <td className="py-4 px-4 font-mono"><MethodBadge method="GET" /></td>
                                            <td className="py-4 px-4 font-mono text-white">/docs</td>
                                            <td className="py-4 px-4 text-[#888]">Returns OpenAPI/Swagger spec</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </section>

                    </div>
                </main>
            </div>
        </div>
    )
}
