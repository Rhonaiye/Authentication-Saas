'use client'

import React from 'react'
import Link from 'next/link'
import { RiCheckLine, RiArrowRightSLine, RiShieldLine, RiVipCrownLine, RiRocketLine } from 'react-icons/ri'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const plans = [
    {
        name: 'Lite',
        price: '₦0',
        desc: 'Core engine features for students and tinkerers.',
        features: [
            '2 Active Projects',
            '10 resource schema limit',
            '50,000 requests/mo',
            'Project Data Isolation',
            'Standard Auth Endpoints',
            'Community Access'
        ],
        button: 'Deploy Free',
        icon: RiRocketLine,
        highlight: false,
    },
    {
        name: 'Pro',
        price: '₦20k',
        desc: 'Advanced isolation and scaling for production apps.',
        features: [
            'Unlimited Projects',
            'Unlimited Resources',
            'High-speed Edge Delivery',
            'Custom Role Logic (RBAC)',
            'Real-time Discussions',
            'Priority Email Support'
        ],
        button: 'Get Full Access',
        icon: RiVipCrownLine,
        highlight: true,
    },
    {
        name: 'Scale',
        price: 'Custom',
        desc: 'Dedicated clusters for mission-critical loads.',
        features: [
            'Multi-region redundancy',
            'S3 High-Speed Storage',
            'Dedicated DB Instance',
            'Custom Auth Providers',
            'White-label Management',
            'Personal Support Engineer'
        ],
        button: 'Contact Support',
        icon: RiShieldLine,
        highlight: false,
    }
]

export default function PricingPage() {
    return (
        <div className="relative min-h-screen pt-32 pb-20 px-8 bg-[#020202] selection:bg-primary/30 font-sans">
            <div className="fixed inset-0 grid-bg fade-grid opacity-10 pointer-events-none" />

            <div className="max-w-5xl mx-auto space-y-20 relative z-10">
                <div className="text-center space-y-4">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[9px] font-mono font-bold tracking-[0.2em] text-primary uppercase"
                    >
                        Transparent Protocols
                    </motion.div>
                    <h1 className="text-3xl md:text-5xl font-display font-black tracking-tighter text-glow uppercase">Scale Economy</h1>
                    <p className="text-sm text-white/40 max-w-xl mx-auto font-medium">Predictable pricing for developers building the next generation of African digital products.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {plans.map((plan, i) => (
                        <motion.div
                            key={plan.name}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className={cn(
                                "glass p-8 rounded-[2rem] flex flex-col relative overflow-hidden group transition-all duration-300",
                                plan.highlight ? "border-primary/40 bg-white/[0.05]" : "hover:border-white/20"
                            )}
                        >
                            <div className="space-y-4 mb-10">
                                <div className="flex items-center justify-between">
                                    <plan.icon className={cn("w-6 h-6", plan.highlight ? "text-primary" : "text-white/20")} />
                                    {plan.highlight && (
                                        <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-primary px-2 py-0.5 rounded-full border border-primary/20">Recommended</span>
                                    )}
                                </div>
                                <div>
                                    <h3 className="text-sm font-display font-bold uppercase tracking-[0.2em] text-white/40 mb-1">{plan.name}</h3>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-4xl font-display font-black text-glow">{plan.price}</span>
                                        {plan.name !== 'Scale' && <span className="text-[10px] font-mono font-bold text-white/20 uppercase">/mo</span>}
                                    </div>
                                </div>
                                <p className="text-[11px] text-white/40 leading-relaxed font-medium">{plan.desc}</p>
                            </div>

                            <ul className="flex-1 space-y-4 mb-10">
                                {plan.features.map(feat => (
                                    <li key={feat} className="flex items-start gap-3 text-[11px] font-medium text-white/60">
                                        <RiCheckLine className="w-4 h-4 text-primary shrink-0" />
                                        {feat}
                                    </li>
                                ))}
                            </ul>

                            <Link
                                href="/signup"
                                className={cn(
                                    "w-full py-3 rounded-full text-center font-mono font-bold uppercase tracking-widest text-xs transition-all",
                                    plan.highlight
                                        ? "button-primary shadow-lg"
                                        : "glass bg-white/5 border-white/5 hover:bg-white/10"
                                )}
                            >
                                {plan.button}
                            </Link>
                        </motion.div>
                    ))}
                </div>

                {/* Local Payment Details - Compact */}
                <div className="glass p-8 rounded-[2rem] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-8 border-dashed">
                    <div className="max-w-md space-y-1">
                        <h3 className="text-lg font-display font-bold uppercase tracking-tight">Pay-As-You-Go Overages</h3>
                        <p className="text-[11px] text-white/40 font-medium leading-relaxed">
                            Exceed your plan limits? Overage billing is handled automatically via **Paystack** or **Flutterwave** at ₦50/1k extra requests.
                        </p>
                    </div>
                    <button className="px-6 py-2 glass-hover rounded-full border border-white/10 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-2">
                        View Full Policy
                        <RiArrowRightSLine className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}
