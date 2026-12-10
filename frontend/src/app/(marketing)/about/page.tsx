'use client'

import React from 'react'
import Link from 'next/link'
import { RiCloudLine, RiFlashlightLine, RiNodeTree, RiTeamFill, RiHeart2Fill, RiArrowLeftLine } from 'react-icons/ri'
import { motion } from 'framer-motion'

export default function AboutPage() {
    return (
        <div className="relative min-h-screen pt-32 pb-20 px-8 bg-[#020202] selection:bg-primary/30 font-sans">
            <div className="fixed inset-0 grid-bg fade-grid opacity-10 pointer-events-none" />

            <div className="max-w-4xl mx-auto space-y-20 relative z-10">
                <div className="space-y-6">
                    <Link href="/" className="inline-flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-white/20 hover:text-white transition-colors group mb-4">
                        <RiArrowLeftLine className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                        Root Context
                    </Link>
                    <h1 className="text-4xl md:text-7xl font-display font-black tracking-tighter text-glow uppercase leading-[0.9]">
                        Operational <br /> <span className="text-primary italic">Intelligence.</span>
                    </h1>
                    <p className="text-sm md:text-lg text-white/40 leading-relaxed font-medium">
                        SpakCloud was founded on the principle of horizontal acceleration. We believe that developers in emerging tech hubs
                        shouldn't be slowed down by backend boilerplate. Our mission is to provide an invisible, high-performance infrastructure
                        that powers the next generation of Nigerian digital services.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-10 border-t border-white/5">
                    <div className="space-y-4">
                        <div className="p-4 bg-primary/10 rounded-2xl w-fit text-primary border border-primary/20">
                            <RiFlashlightLine className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-display font-black uppercase tracking-tight">Latency Zero</h3>
                        <p className="text-[11px] text-white/40 leading-relaxed font-medium">Built for speed. Our request engine is optimized for the intermittent connectivity of emerging markets.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="p-4 bg-secondary/10 rounded-2xl w-fit text-secondary border border-secondary/20">
                            <RiNodeTree className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-display font-black uppercase tracking-tight">Isolated Ops</h3>
                        <p className="text-[11px] text-white/40 leading-relaxed font-medium">Every project is a fortress. We use advanced containerization of data logic to ensure absolute security.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="p-4 bg-accent/10 rounded-2xl w-fit text-accent border border-accent/20">
                            <RiTeamFill className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-display font-black uppercase tracking-tight">Hyper Local</h3>
                        <p className="text-[11px] text-white/40 leading-relaxed font-medium">Payment logic and support systems customized for the Nigerian ecosystem from the ground up.</p>
                    </div>
                </div>

                <div className="glass p-12 rounded-[3rem] border border-white/5 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 space-y-8 relative overflow-hidden">
                    <div className="flex items-center gap-4 text-glow">
                        <RiHeart2Fill className="w-5 h-5 text-primary" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">Protocol Ethics</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-display font-black leading-tight uppercase">Reducing the barrier to digital architecture.</h2>
                    <p className="text-white/40 leading-relaxed text-sm font-medium">
                        We don't just provide storage; we provide a methodology for building software that scales.
                        SpakCloud is the silent partner of hundreds of developers shipping secure, efficient code every day.
                    </p>
                </div>
            </div>
        </div>
    )
}
