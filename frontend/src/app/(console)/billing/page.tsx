'use client'

import React, { useState, useEffect } from 'react'
import {
    CreditCard,
    Zap,
    Shield,
    Database,
    HardDrive,
    Check,
    ChevronRight,
    ArrowUpRight,
    History,
    ExternalLink,
    BadgeDollarSign,
    Lock,
    RefreshCw
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { apiSvc } from '@/lib/api'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function BillingPage() {
    const { user } = useAuth()
    const [plans, setPlans] = useState<any[]>([])
    const [subscription, setSubscription] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchBillingData()
    }, [])

    const fetchBillingData = async () => {
        try {
            setLoading(true)
            const [plansRes, subRes] = await Promise.all([
                apiSvc.getBillingPlans(),
                apiSvc.getSubscription()
            ])
            setPlans(plansRes.data.plans)
            setSubscription(subRes.data.subscription)
        } catch (error) {
            console.error('Failed to fetch billing data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpgrade = async (planId: string) => {
        try {
            const res = await apiSvc.createCheckoutSession(planId)
            if (res.data.url) {
                window.location.href = res.data.url
            }
        } catch (error) {
            console.error('Checkout failed:', error)
        }
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-20 min-h-[60vh]">
                <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                <p className="text-xs font-black uppercase tracking-widest text-[#444]">Loading billing portal...</p>
            </div>
        )
    }

    const currentPlan = subscription?.plan || { name: 'Free', limits: { max_projects: 1, max_api_calls_monthly: 10000, max_storage_bytes: 104857600 } }

    return (
        <div className="max-w-6xl mx-auto space-y-12 pt-4 pb-20 px-4 sm:px-0">
            <header>
                <h2 className="text-2xl font-bold tracking-tight">Plans & Billing</h2>
                <p className="text-[#666] text-sm mt-1">
                    Manage your subscription, resource limits, and payment methods.
                </p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Current Usage Card */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="v-card bg-gradient-to-br from-black to-[#050505] p-8 border-[#333] relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
                            <BadgeDollarSign className="w-40 h-40" />
                        </div>

                        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <span className="text-[10px] font-black bg-blue-500 text-white px-2 py-0.5 rounded-full uppercase tracking-widest">Active Plan</span>
                                <h3 className="text-4xl font-black mt-3 flex items-center gap-2">
                                    {currentPlan.display_name || currentPlan.name}
                                    <span className="text-sm font-medium text-[#444] tracking-normal inline-block mt-2">v0.9.4</span>
                                </h3>
                                <p className="text-[#666] text-sm mt-2 max-w-sm">
                                    {subscription?.status === 'active'
                                        ? `Your subscription is active. Renewing on ${new Date(subscription.end_date || Date.now()).toLocaleDateString()}.`
                                        : 'You are currently on the free-tier workspace. Upgrade for higher limits and priority support.'}
                                </p>
                            </div>
                            <div className="flex flex-col gap-2">
                                <button onClick={() => fetchBillingData()} className="px-8 py-3 text-xs font-bold text-[#444] hover:text-white transition-colors">Refresh Status</button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12 pt-12 border-t border-[#1f1f1f]">
                            {[
                                { label: 'Requests', val: '0', max: currentPlan.limits?.max_api_calls_monthly?.toLocaleString(), icon: Zap },
                                { label: 'Storage', val: '0MB', max: Math.round((currentPlan.limits?.max_storage_bytes || 0) / (1024 * 1024)) + 'MB', icon: HardDrive },
                                { label: 'Projects', val: (user as any)?.projects?.length || '1', max: currentPlan.limits?.max_projects, icon: Database },
                            ].map((stat, i) => (
                                <div key={i} className="space-y-4">
                                    <div className="flex items-center gap-2 text-[#444]">
                                        <stat.icon className="w-3.5 h-3.5" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">{stat.label}</span>
                                    </div>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-xl font-bold text-white">{stat.val}</span>
                                        <span className="text-xs text-[#444]">/ {stat.max}</span>
                                    </div>
                                    <div className="h-1 bg-[#111] rounded-full overflow-hidden">
                                        <div className="h-full bg-white/20" style={{ width: `5%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-[11px] font-bold text-[#444] uppercase tracking-wider px-2">Select a Plan</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {plans.map((tier, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        "v-card p-6 flex flex-col transition-all hover:scale-[1.02]",
                                        subscription?.plan?._id === tier._id ? "border-blue-500/50 bg-blue-500/[0.02]" : "border-[#1f1f1f] grayscale-[0.8] hover:grayscale-0"
                                    )}
                                >
                                    <h5 className="text-lg font-bold">{tier.display_name}</h5>
                                    <div className="flex items-baseline gap-1 mt-1">
                                        <span className="text-2xl font-black">${tier.price_monthly}</span>
                                        <span className="text-[10px] text-[#444] font-bold uppercase">/ month</span>
                                    </div>
                                    <p className="text-[11px] text-[#666] mt-4 flex-1 leading-relaxed">{tier.description}</p>
                                    <div className="space-y-3 mt-8">
                                        <div className="flex items-start gap-2">
                                            <Check className="w-3 h-3 text-green-500 shrink-0 mt-0.5" />
                                            <span className="text-[10px] text-[#888] font-medium leading-tight">{tier.limits?.max_api_calls_monthly?.toLocaleString()} Monthly reqs</span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Check className="w-3 h-3 text-green-500 shrink-0 mt-0.5" />
                                            <span className="text-[10px] text-[#888] font-medium leading-tight">{Math.round(tier.limits?.max_storage_bytes / (1024 * 1024))}MB Storage</span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => subscription?.plan?._id !== tier._id && handleUpgrade(tier._id)}
                                        className={cn(
                                            "w-full mt-10 py-2.5 rounded text-[11px] font-bold tracking-widest uppercase transition-all",
                                            subscription?.plan?._id === tier._id ? "bg-[#1f1f1f] text-[#666] cursor-default" : "bg-white text-black hover:bg-white/90"
                                        )}>
                                        {subscription?.plan?._id === tier._id ? 'Current Plan' : 'Select Plan'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Billing Sidebar */}
                <div className="space-y-6">
                    <div className="v-card border-[#1f1f1f]">
                        <h4 className="text-[11px] font-bold text-[#444] uppercase tracking-wider mb-6 flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-[#444]" />
                            Payment Method
                        </h4>
                        <button className="w-full mt-4 flex items-center justify-center gap-2 py-4 border border-dashed border-[#1f1f1f] rounded text-[10px] font-bold text-[#444] hover:text-[#888] hover:border-[#333] transition-all">
                            No Payment Method Found
                        </button>
                    </div>

                    <div className="p-6 bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/10 rounded-lg">
                        <div className="flex items-center gap-3 mb-4">
                            <Shield className="w-5 h-5 text-blue-500" />
                            <h5 className="text-sm font-bold text-white uppercase tracking-tight">Need Enterprise?</h5>
                        </div>
                        <p className="text-xs text-[#888] leading-relaxed mb-6">For organizations requiring advanced compliance (SOC2/GDPR), custom SLAs, and multi-region deployment.</p>
                        <button className="w-full py-2 bg-blue-500/20 border border-blue-500/30 rounded text-[11px] font-bold text-blue-400 hover:bg-blue-500/30 transition-all uppercase tracking-widest">Talk to Sales</button>
                    </div>
                </div>
            </div>
        </div>
    )
}
