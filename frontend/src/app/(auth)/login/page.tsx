'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    RiCloudLine,
    RiArrowLeftLine,
    RiMailLine,
    RiLockPasswordLine,
    RiGithubFill,
    RiTwitterFill,
    RiPulseLine,
    RiShieldCheckLine,
    RiServerLine,
    RiFlashlightLine,
    RiCommandLine
} from 'react-icons/ri'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'
import { storeTokens } from '@/lib/authUtils'

export default function LoginPage() {
    const router = useRouter()
    const { checkAuth } = useAuth()
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await api.post('/auth/login', formData)
            const { accessToken, refreshToken, user } = response.data

            storeTokens(accessToken, refreshToken)
            localStorage.setItem('user', JSON.stringify(user))

            checkAuth()
            router.push('/dashboard')
        } catch (err: any) {
            console.error('Login error:', err)
            setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen bg-black font-sans selection:bg-primary/30 overflow-hidden">
            {/* Ambient Background Elements */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/5 blur-[120px] rounded-full" />
            </div>

            {/* Left Side: Auth Form Container */}
            <div className="flex-1 flex flex-col relative z-20 overflow-y-auto">
                <div className="p-8 md:p-12">
                    <Link href="/" className="group inline-flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#666] hover:text-white transition-colors">
                        <RiArrowLeftLine className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        Back to Terminal
                    </Link>
                </div>

                <div className="flex-1 flex items-center justify-center p-8 pb-20">
                    <div className="w-full max-w-[400px] space-y-10">
                        <div className="space-y-4">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                            >
                                <RiCloudLine className="w-6 h-6 text-black" />
                            </motion.div>
                            <div className="space-y-1">
                                <h1 className="text-3xl font-display font-black tracking-tight text-white uppercase">Authorize.</h1>
                                <p className="text-[#666] text-sm font-medium">System access required to proceed.</p>
                            </div>
                        </div>

                        <form className="space-y-6" onSubmit={handleSubmit}>
                            <AnimatePresence mode="wait">
                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="bg-red-500/10 border border-red-500/20 text-red-500 text-xs py-3.5 px-4 rounded-lg flex items-center gap-3"
                                    >
                                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                        {error}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="space-y-5">
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold tracking-widest text-[#444] px-1">Access Identity</label>
                                    <div className="relative group">
                                        <RiMailLine className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444] group-focus-within:text-white transition-colors" />
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="node@cloudspak.dev"
                                            className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-xl py-3.5 pl-11 pr-4 outline-none focus:border-white focus:ring-4 focus:ring-white/5 transition-all text-sm font-medium text-white placeholder:text-[#333]"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center px-1">
                                        <label className="text-[10px] uppercase font-bold tracking-widest text-[#444]">Secure Hash</label>
                                        <button type="button" className="text-[10px] font-bold text-[#666] hover:text-white transition-colors">Forgot?</button>
                                    </div>
                                    <div className="relative group">
                                        <RiLockPasswordLine className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444] group-focus-within:text-white transition-colors" />
                                        <input
                                            type="password"
                                            required
                                            minLength={8}
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            placeholder="••••••••"
                                            className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-xl py-3.5 pl-11 pr-4 outline-none focus:border-white focus:ring-4 focus:ring-white/5 transition-all text-sm font-medium text-white placeholder:text-[#333]"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-white text-black rounded-xl font-bold text-sm tracking-tight hover:bg-[#eaeaea] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_20px_rgba(255,255,255,0.1)]"
                            >
                                {loading ? 'Validating Keys...' : 'Authorize System'}
                            </button>
                        </form>

                        <div className="space-y-6">
                            <div className="relative flex items-center">
                                <div className="flex-grow border-t border-[#111]"></div>
                                <span className="flex-shrink mx-4 text-[9px] uppercase font-bold tracking-[0.2em] text-[#222]">Secondary Verification</span>
                                <div className="flex-grow border-t border-[#111]"></div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <button className="flex items-center justify-center gap-2 py-3 border border-[#1f1f1f] bg-[#050505] rounded-xl text-[11px] font-bold hover:bg-[#0a0a0a] hover:border-[#333] transition-all">
                                    <RiGithubFill className="w-4 h-4" /> Github
                                </button>
                                <button className="flex items-center justify-center gap-2 py-3 border border-[#1f1f1f] bg-[#050505] rounded-xl text-[11px] font-bold hover:bg-[#0a0a0a] hover:border-[#333] transition-all">
                                    <RiTwitterFill className="w-4 h-4" /> Twitter
                                </button>
                            </div>
                        </div>

                        <p className="text-center text-xs font-medium text-[#444]">
                            New node in the cluster? <Link href="/signup" className="text-white hover:underline underline-offset-4">Provision account</Link>
                        </p>
                    </div>
                </div>
            </div>

            {/* Right Side: Showcase */}
            <div className="hidden lg:flex flex-1 bg-[#050505] border-l border-[#111] relative items-center justify-center p-20 overflow-hidden">
                {/* Visual Grid */}
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '32px 32px' }}
                />

                <div className="relative z-10 w-full max-w-lg space-y-12">
                    <div className="space-y-6">

                        <h2 className="text-5xl font-display font-black tracking-tight leading-[1.1] text-white uppercase italic">
                            Infinite <br />
                            <span className="text-transparent border-text stroke-white" style={{ WebkitTextStroke: '1px rgba(255,255,255,0.2)' }}>Scale</span> <br />
                            One Hub.
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { icon: RiServerLine, label: 'Bare Metal', value: 'High Perf', color: 'text-blue-500' },
                            { icon: RiShieldCheckLine, label: 'Encryption', value: 'Military', color: 'text-green-500' },
                            { icon: RiPulseLine, label: 'Uptime', value: '99.99%', color: 'text-primary' },
                            { icon: RiFlashlightLine, label: 'Latency', value: '< 10ms', color: 'text-yellow-500' }
                        ].map((stat, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 * i }}
                                className="p-6 bg-[#0a0a0a] border border-[#1f1f1f] rounded-2xl space-y-3 group hover:border-[#333] transition-colors"
                            >
                                <stat.icon className={cn("w-6 h-6", stat.color)} />
                                <div>
                                    <div className="text-[10px] font-black uppercase tracking-widest text-[#444]">{stat.label}</div>
                                    <div className="text-sm font-bold text-white mb-1">{stat.value}</div>
                                    <div className="h-1 w-full bg-[#111] rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: '100%' }}
                                            transition={{ duration: 1.5, delay: 0.5 + (0.1 * i) }}
                                            className={cn("h-full bg-current", stat.color.replace('text-', 'bg-'))}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    <div className="p-8 bg-gradient-to-br from-white/[0.02] to-transparent border border-white/5 rounded-[2rem] relative group overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <RiCommandLine className="w-20 h-20" />
                        </div>
                        <p className="text-[#888] text-sm leading-relaxed italic pr-12 font-medium">
                            "The transition to Cloudspak was seamless. Their bare-metal performance and edge optimization allowed us to scale our API traffic 40x without a single millisecond of downtime."
                        </p>
                        <div className="mt-6 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/10" />
                            <div>
                                <div className="text-xs font-bold text-white">Alex Rivera</div>
                                <div className="text-[10px] font-bold text-[#444] uppercase tracking-widest">CTO, HyperStream</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .border-text {
                    color: transparent;
                }
            `}</style>
        </div>
    )
}
