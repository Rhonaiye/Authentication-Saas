'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
    Database,
    Lock,
    Zap,
    Webhook,
    Code2,
    ChevronRight,
    Terminal,
    ArrowRight,
    Copy,
    Check,
    Globe,
    ShieldCheck,
    Cloud,
    Activity,
    List,
    Smartphone,
    Server,
    Laptop,
    Workflow
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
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
        <div className="bg-[#050505] border border-white/10 rounded-xl overflow-hidden relative group h-full flex flex-col">
            {title ? (
                <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border-b border-white/10 shrink-0">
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
            <div className="p-5 overflow-x-auto text-left flex-1 bg-[#050505]">
                <pre className="text-[12px] font-mono text-[#00f0ff] leading-relaxed whitespace-pre-wrap">
                    {code}
                </pre>
            </div>
        </div>
    )
}

const ALL_FEATURES = [
    {
        id: 'apis',
        icon: Database,
        title: 'Instant APIs',
        desc: 'Define data schemas and immediately start consuming REST APIs. No boilerplate. Features auto-generated endpoints and built-in models.',
        color: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/20',
        codeTitle: 'POST /resources/posts',
        codeCode: `curl -X POST https://api.cloudspak.com/api/projects/{PID}/resources/posts \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "My first automated post",
    "content": "Hello world!"
  }'`
    },
    {
        id: 'auth',
        icon: Lock,
        title: 'Authentication',
        desc: 'Add complete user identity instantly. Supports Email, Magic Links, and 11+ major social logins like Google and GitHub out of the box.',
        color: 'text-purple-400',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/20',
        codeTitle: 'POST /auth/login',
        codeCode: `// Standard REST API for headless authentication
const res = await fetch('https://api.cloudspak.com/api/projects/{PID}/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'secure_password123'
  })
});

const { session } = await res.json();
console.log('JWT Access Token:', session.access_token);`
    },
    {
        id: 'realtime',
        icon: Zap,
        title: 'Realtime Engine',
        desc: 'Sync data instantly. Build chat apps, multiplayer experiences, and live dashboards using our managed WebSocket infrastructure.',
        color: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/20',
        codeTitle: 'React Socket Client',
        codeCode: `import { io } from 'socket.io-client';

const socket = io('https://api.cloudspak.com', {
  auth: { token: 'JWT', projectId: 'PID' }
});

socket.emit('subscribe:channel', { channel: 'chat' });

socket.on('message:received', (data) => {
  console.log('New message:', data);
});`
    },
    {
        id: 'edge',
        icon: Code2,
        title: 'Edge Functions',
        desc: 'Deploy custom TypeScript/JavaScript globally. Perfect for handling Stripe webhooks, complex validation, or custom business logic with zero latency.',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/20',
        codeTitle: 'Edge Worker',
        codeCode: `export default async function(req, env, ctx) {
  // Execute custom logic globally with 0ms cold starts
  const { userId } = req.body;
  
  const stripeCustomer = await stripe.customers.create({
    metadata: { userId }
  });

  return { status: 200, data: stripeCustomer };
}`
    },
    {
        id: 'webhooks',
        icon: Webhook,
        title: 'Webhooks',
        desc: 'Event-driven architecture made simple. Automatically notify your other services whenever data changes or users sign up, secured by HMAC.',
        color: 'text-pink-400',
        bg: 'bg-pink-500/10',
        border: 'border-pink-500/20',
        codeTitle: 'Webhook Payload Payload',
        codeCode: `// Example POST payload arriving at your server
{
  "event": "auth.login",
  "timestamp": "2026-02-24T20:45:00Z",
  "data": {
    "userId": "user_1234abcd",
    "email": "developer@example.com",
    "provider": "github"
  }
}`
    }
];

export default function LandingPage() {
    const [activeTab, setActiveTab] = useState(ALL_FEATURES[0].id)

    const activeFeature = ALL_FEATURES.find(f => f.id === activeTab) || ALL_FEATURES[0];

    return (
        <div className="relative overflow-hidden bg-[#020202] font-sans selection:bg-blue-500/30 text-white">
            {/* Background Grid */}
            <div className="fixed inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

            {/* Subdued Glows */}
            <div className="absolute inset-x-0 top-0 h-[800px] pointer-events-none overflow-hidden -z-10 flex justify-center">
                <div className="absolute top-[-20%] w-[800px] h-[400px] bg-blue-500/20 blur-[120px] rounded-full" />
                <div className="absolute top-[10%] w-[600px] h-[300px] bg-emerald-500/10 blur-[150px] rounded-full" />
            </div>

            {/* Tight, Punchy Hero Section */}
            <section className="relative pt-40 pb-20 px-6 z-10 text-center">
                <div className="max-w-3xl mx-auto space-y-6">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.1] text-white max-w-2xl mx-auto"
                    >
                        Build backends faster, <br />
                        <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">scale without limits.</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="text-base md:text-xl text-[#888] max-w-xl mx-auto leading-relaxed"
                    >
                        We handle your API endpoints, authentication, and serverless logic so you can focus strictly on building your product.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
                    >
                        <Link href="/signup" className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-white text-black text-sm font-bold shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:bg-gray-200 transition-all flex items-center justify-center gap-2">
                            Start for Free
                        </Link>
                        <Link href="/docs" className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                            <Terminal className="w-4 h-4" /> Documentation
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* Frameworks / Use Anywhere */}
            <section className="py-12 border-y border-white/5 bg-white/[0.01] relative z-10 overflow-hidden">
                <div className="max-w-6xl mx-auto px-6 text-center">
                    <p className="text-sm font-medium text-[#666] uppercase tracking-widest mb-8">Works everywhere you do</p>
                    <div className="flex flex-wrap justify-center items-center gap-6 md:gap-12 opacity-50">
                        <div className="flex items-center gap-2 font-bold text-lg"><Laptop className="w-5 h-5" /> React & Next.js</div>
                        <div className="flex items-center gap-2 font-bold text-lg"><Globe className="w-5 h-5" /> Vue & Nuxt</div>
                        <div className="flex items-center gap-2 font-bold text-lg"><Smartphone className="w-5 h-5" /> iOS & Android</div>
                        <div className="flex items-center gap-2 font-bold text-lg"><Server className="w-5 h-5" /> Node.js & Python</div>
                    </div>
                </div>
            </section>

            {/* Interactive All-In-One Feature Hub */}
            <section className="py-32 px-6 relative z-10 max-w-6xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-16 space-y-4"
                >
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white">All features. One platform.</h2>
                    <p className="text-[#888] text-lg max-w-2xl mx-auto">Everything you need to build complex applications is built-in and ready to use immediately.</p>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:h-[450px]">
                    {/* Left Side menu */}
                    <div className="lg:col-span-4 flex flex-col gap-2">
                        {ALL_FEATURES.map((feature, idx) => {
                            const isActive = activeTab === feature.id;
                            const Icon = feature.icon;
                            return (
                                <motion.button
                                    initial={{ opacity: 0, x: -20 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: idx * 0.1 }}
                                    key={feature.id}
                                    onClick={() => setActiveTab(feature.id)}
                                    className={cn(
                                        "w-full text-left p-4 rounded-xl border flex gap-4 transition-all overflow-hidden",
                                        isActive
                                            ? "bg-white/10 border-white/20 shadow-lg"
                                            : "bg-transparent border-transparent hover:bg-white/[0.05]"
                                    )}
                                >
                                    <div className={cn("w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border", feature.bg, feature.border)}>
                                        <Icon className={cn("w-5 h-5", feature.color)} />
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className={cn("font-bold", isActive ? "text-white" : "text-[#aaa]")}>{feature.title}</h3>
                                        <AnimatePresence>
                                            {isActive && (
                                                <motion.p
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    className="text-[#888] text-sm leading-relaxed"
                                                >
                                                    {feature.desc}
                                                </motion.p>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </motion.button>
                            );
                        })}
                    </div>

                    {/* Right side Code Preview Area */}
                    <div className="lg:col-span-8 lg:h-full relative shrink-0">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeFeature.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2 }}
                                className="h-full rounded-xl border border-white/10 shadow-2xl overflow-hidden glass p-1 bg-[#0a0a0a]/50"
                            >
                                <CodeBlock
                                    title={activeFeature.codeTitle}
                                    code={activeFeature.codeCode}
                                    language="typescript"
                                />
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </section>

            {/* Bento Grid Features - Remaining Items */}
            <section className="py-24 px-6 relative z-10 max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4"
                    >
                        <ShieldCheck className="w-8 h-8 text-blue-400" />
                        <h3 className="text-xl font-bold text-white">Secure Edge Routing</h3>
                        <p className="text-[#888] text-sm leading-relaxed">Granular Role-Based Access Controls (RBAC) applied at the network edge before data ever reaches your application.</p>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.2 }}
                        className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4"
                    >
                        <Activity className="w-8 h-8 text-emerald-400" />
                        <h3 className="text-xl font-bold text-white">Global Analytics</h3>
                        <p className="text-[#888] text-sm leading-relaxed">Every request is logged and aggregated into visual dashboards showing traffic patterns, error rates, and API usage.</p>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 }}
                        className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4"
                    >
                        <List className="w-8 h-8 text-purple-400" />
                        <h3 className="text-xl font-bold text-white">API Explorer</h3>
                        <p className="text-[#888] text-sm leading-relaxed">Test your auto-generated APIs directly from the dashboard. Use Template Models to quickly spin up massive data sets.</p>
                    </motion.div>
                </div>
            </section>

            {/* Bottom CTA */}
            <section className="py-32 px-6 relative z-10">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.8 }}
                    className="max-w-4xl mx-auto text-center space-y-8 p-12 rounded-[3rem] border border-white/10 bg-gradient-to-b from-white/5 to-transparent relative overflow-hidden group"
                >
                    <div className="absolute inset-0 bg-blue-500/10 blur-[100px] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 -z-10" />

                    <h2 className="text-4xl md:text-6xl font-black tracking-tighter text-white">
                        Start your next project with CloudSpak.
                    </h2>
                    <p className="text-xl text-[#888] max-w-2xl mx-auto">
                        Join developers building faster, more scalable applications without the infrastructure headache.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                        <Link href="/signup" className="w-full sm:w-auto px-10 py-4 rounded-lg bg-white text-black text-sm font-bold shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:scale-105 transition-transform">
                            Create Free Account
                        </Link>
                    </div>
                </motion.div>
            </section>

            {/* Simple Footer */}
            <footer className="py-12 px-6 border-t border-white/5">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
                            <Cloud className="w-5 h-5 text-black" />
                        </div>
                        <span className="font-bold text-white tracking-tight">CloudSpak</span>
                    </div>

                    <div className="flex gap-6 text-sm text-[#888]">
                        <Link href="/docs" className="hover:text-white transition-colors">Documentation</Link>
                        <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
                        <Link href="/about" className="hover:text-white transition-colors">About</Link>
                    </div>

                    <div className="text-sm text-[#444]">
                        © {new Date().getFullYear()} CloudSpak Systems. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    )
}
