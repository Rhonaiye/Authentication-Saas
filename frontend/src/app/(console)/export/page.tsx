'use client'

import React from 'react'
import {
    FileJson,
    Download,
    ShieldCheck,
    History,
    RefreshCw,
    Archive
} from 'lucide-react'
import { motion } from 'framer-motion'

export default function ExportPage() {
    return (
        <div className="space-y-8">
            <header className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight text-glow">Portable Config</h2>
                    <p className="text-white/40 mt-1">Export your project schemas and roles as a portable JSON file.</p>
                </div>
                <button className="button-primary px-8 py-3 rounded-2xl font-bold flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Start Full Backup
                </button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Action Card */}
                <div className="lg:col-span-2 glass p-10 rounded-[3rem] space-y-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

                    <div className="flex items-start gap-8">
                        <div className="p-5 bg-primary/10 rounded-[2rem] border border-primary/20">
                            <FileJson className="w-10 h-10 text-primary" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl font-bold">Standard Export (v1.0)</h3>
                            <p className="text-white/40 max-w-md leading-relaxed">
                                Includes all active Resource Definitions, Field Types, Validation Rules, and Project Roles.
                                Perfect for migrating across environments or version controlling your schema.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-6 glass rounded-[2rem] border border-white/5 space-y-3">
                            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">Included Objects</p>
                            <p className="text-xl font-bold">24 Definitions</p>
                        </div>
                        <div className="p-6 glass rounded-[2rem] border border-white/5 space-y-3">
                            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">File Format</p>
                            <p className="text-xl font-bold">JSON Archive</p>
                        </div>
                    </div>

                    <div className="pt-6 flex gap-4">
                        <button className="flex-1 py-4 glass-hover rounded-2xl font-bold border border-white/5 flex items-center justify-center gap-3">
                            <RefreshCw className="w-4 h-4 text-white/20" />
                            Preview Content
                        </button>
                    </div>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                    <div className="glass p-8 rounded-[2.5rem] space-y-6">
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white/20">Export History</h4>
                        <div className="space-y-4">
                            {[
                                { date: 'Feb 19, 2026', type: 'Full Backup', size: '42KB' },
                                { date: 'Feb 15, 2026', type: 'Schema Only', size: '12KB' }
                            ].map((h, i) => (
                                <div key={i} className="flex items-center justify-between group">
                                    <div className="flex items-center gap-3">
                                        <History className="w-4 h-4 text-white/20" />
                                        <div>
                                            <p className="text-xs font-bold text-white/60">{h.date}</p>
                                            <p className="text-[10px] text-white/20 uppercase font-black">{h.type}</p>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-bold text-white/20 group-hover:text-primary transition-colors cursor-pointer">{h.size}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-green-500/10 to-transparent border border-green-500/20 space-y-4">
                        <ShieldCheck className="w-8 h-8 text-green-400" />
                        <h4 className="font-bold">Encrypted at rest</h4>
                        <p className="text-xs text-white/40 leading-relaxed">
                            All exports are generated on-the-fly and never stored temporarily on our edge nodes. Your schema data stays yours.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
