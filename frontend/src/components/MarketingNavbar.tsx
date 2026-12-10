'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, Lock, Zap, Code2, Webhook, ChevronDown, Rocket, Cloud } from 'lucide-react'

const NAV_FEATURES = [
    { name: 'Instant APIs', desc: 'Define schemas and get instant REST APIs', icon: Database, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { name: 'Authentication', desc: 'Complete identity, OAuth & sessions', icon: Lock, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { name: 'Realtime Engine', desc: 'Managed WebSockets and pub/sub', icon: Zap, color: 'text-orange-400', bg: 'bg-orange-400/10' },
    { name: 'Edge Functions', desc: 'Serverless TS execution globally', icon: Code2, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { name: 'Webhooks', desc: 'Event-driven server notifications', icon: Webhook, color: 'text-pink-400', bg: 'bg-pink-400/10' },
]

export default function MarketingNavbar() {
    const [isFeaturesOpen, setIsFeaturesOpen] = useState(false)

    return (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-4xl px-4">
            <nav className="glass bg-[#050505]/80 backdrop-blur-md rounded-full px-6 h-14 flex items-center justify-between shadow-[0_0_30px_rgba(0,0,0,0.5)] border border-white/10 relative">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                        <Cloud className="w-5 h-5 text-black" />
                    </div>
                    <span className="font-display font-bold text-sm tracking-tight text-white">CloudSpak</span>
                </Link>

                {/* Links */}
                <div className="hidden md:flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-[#888]">

                    {/* Features Dropdown Wrapper */}
                    <div
                        onMouseEnter={() => setIsFeaturesOpen(true)}
                        onMouseLeave={() => setIsFeaturesOpen(false)}
                        className="relative"
                    >
                        <button
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-full transition-colors ${isFeaturesOpen ? 'text-white bg-white/5' : 'hover:text-white hover:bg-white/5'}`}
                        >
                            Features <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${isFeaturesOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Mega Menu Dropdown */}
                        <AnimatePresence>
                            {isFeaturesOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2, ease: "easeOut" }}
                                    className="absolute top-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-[650px] p-6 bg-[#0a0a0a]/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] grid grid-cols-2 gap-x-8 gap-y-4 origin-top"
                                >
                                    {NAV_FEATURES.map((feature) => {
                                        const Icon = feature.icon;
                                        return (
                                            <Link href="/#features" key={feature.name} onClick={() => setIsFeaturesOpen(false)} className="flex gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors group">
                                                <div className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center ${feature.bg} group-hover:scale-110 transition-transform`}>
                                                    <Icon className={`w-5 h-5 ${feature.color}`} />
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="text-[13px] font-sans font-bold text-white capitalize tracking-normal">{feature.name}</div>
                                                    <div className="text-[12px] font-sans text-[#888] font-normal tracking-wide leading-relaxed normal-case">{feature.desc}</div>
                                                </div>
                                            </Link>
                                        )
                                    })}

                                    <div className="col-span-2 mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                                                <Rocket className="w-4 h-4 text-blue-400" />
                                            </div>
                                            <span className="text-[13px] tracking-normal font-sans text-[#aaa] normal-case">Everything you need to build scalable backends instantly.</span>
                                        </div>
                                        <Link href="/docs" onClick={() => setIsFeaturesOpen(false)} className="text-sm font-sans font-medium text-white hover:text-blue-400 transition-colors normal-case tracking-normal">
                                            Read Docs &rarr;
                                        </Link>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <Link href="/pricing" className="px-4 py-2 rounded-full hover:text-white hover:bg-white/5 transition-colors">Pricing</Link>
                    <Link href="/docs" className="px-4 py-2 rounded-full hover:text-white hover:bg-white/5 transition-colors">Docs</Link>
                </div>

                {/* Auth */}
                <div className="flex items-center gap-4">
                    <Link href="/login" className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#888] hover:text-white transition-colors">Login</Link>
                    <Link href="/signup" className="bg-white text-black px-5 py-2 rounded-full text-[11px] font-mono font-bold uppercase tracking-widest hover:scale-105 transition-transform">
                        Start Free
                    </Link>
                </div>
            </nav>
        </div>
    )
}
