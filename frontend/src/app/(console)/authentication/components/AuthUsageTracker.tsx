'use client'

import React, { useEffect, useState } from 'react'
import { Users, Activity, TrendingUp, Database, Zap } from 'lucide-react'

interface AuthStats {
    total_users: number
    monthly_active_users: number
    max_monthly_active_users: number
    mau_percentage: number
    active_sessions: number
    new_users_this_month: number
}

interface AuthUsageTrackerProps {
    projectId: string
    apiKey: string
}

const AuthUsageTracker = ({ projectId, apiKey }: AuthUsageTrackerProps) => {
    const [stats, setStats] = useState<AuthStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const apiBase = process.env.NEXT_PUBLIC_API_URL || ''
                const res = await fetch(`${apiBase}/api/projects/${projectId}/auth/stats`, {
                    headers: { 'x-api-key': apiKey }
                })
                if (res.ok) {
                    const data = await res.json()
                    setStats(data)
                }
            } catch {
                // Silently fail – stats are non-critical
            } finally {
                setLoading(false)
            }
        }
        if (projectId && apiKey) fetchStats()
    }, [projectId, apiKey])

    const getBarColor = (pct: number) =>
        pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'

    if (loading) {
        return (
            <div className="rounded-2xl bg-gray-950 border border-gray-800 p-6 animate-pulse">
                <div className="h-4 w-40 bg-gray-800 rounded mb-4" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-16 bg-gray-900 rounded-xl" />
                    ))}
                </div>
            </div>
        )
    }

    if (!stats) return null

    return (
        <div className="rounded-2xl bg-gray-950 border border-gray-800 p-6 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-purple-400" />
                    <h4 className="text-sm font-bold">Auth Usage</h4>
                </div>
                <a
                    href="/authentication/sessions"
                    className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
                >
                    <Activity className="w-3 h-3" /> View sessions →
                </a>
            </div>

            {/* MAU Progress Bar (Primary metric) */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider">
                        Monthly Active Users (MAU)
                    </span>
                    <span className="text-[11px] font-mono font-bold">
                        <span className={
                            stats.mau_percentage >= 90 ? 'text-red-400' :
                                stats.mau_percentage >= 70 ? 'text-amber-400' : 'text-emerald-400'
                        }>
                            {stats.monthly_active_users.toLocaleString()}
                        </span>
                        <span className="text-gray-600"> / {stats.max_monthly_active_users.toLocaleString()}</span>
                    </span>
                </div>
                <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-700 ${getBarColor(stats.mau_percentage)}`}
                        style={{ width: `${stats.mau_percentage}%` }}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-600">{stats.mau_percentage}% utilized</span>
                    {stats.mau_percentage >= 80 && (
                        <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                            <Zap className="w-3 h-3" />
                            Consider upgrading your plan
                        </span>
                    )}
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard
                    icon={<Users className="w-4 h-4 text-blue-400" />}
                    label="Total Users"
                    value={stats.total_users.toLocaleString()}
                />
                <StatCard
                    icon={<TrendingUp className="w-4 h-4 text-green-400" />}
                    label="New This Month"
                    value={`+${stats.new_users_this_month.toLocaleString()}`}
                    valueClass="text-green-400"
                />
                <StatCard
                    icon={<Activity className="w-4 h-4 text-purple-400" />}
                    label="Active Sessions"
                    value={stats.active_sessions.toLocaleString()}
                />
            </div>

            {/* Cross-link */}
            <p className="text-[10px] text-gray-700">
                MAU resets on the 1st of each month. {"→"}
                <a href="/authentication/directory" className="text-blue-400 hover:underline ml-1">
                    Manage users
                </a>
            </p>
        </div>
    )
}

const StatCard = ({
    icon,
    label,
    value,
    valueClass = 'text-white'
}: {
    icon: React.ReactNode
    label: string
    value: string
    valueClass?: string
}) => (
    <div className="bg-gray-900/50 rounded-xl p-3 border border-gray-800/50 space-y-1">
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
            {icon} {label}
        </div>
        <div className={`text-lg font-black tabular-nums ${valueClass}`}>{value}</div>
    </div>
)

export default AuthUsageTracker
