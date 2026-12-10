'use client'

import React, { useState, useEffect } from 'react'
import { Activity, AlertCircle, CheckCircle2, Zap, Layout, MessageCircle, Layers, ArrowUpRight } from 'lucide-react'
import { useProject } from '@/context/ProjectContext'
import axios from 'axios'
import { motion, AnimatePresence } from 'framer-motion'

export default function UsageMetrics({ projectId }: { projectId?: string }) {
  const { activeProject } = useProject()
  const targetProjectId = projectId || activeProject?.id

  const [metrics, setMetrics] = useState({
    tier: 'free',
    concurrentConnections: 0,
    monthlyMessages: 0,
    limits: {
      concurrentConnections: 5,
      messagesPerMonth: 1000,
      channels: 3,
    },
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!targetProjectId) return

    const fetchMetrics = async () => {
      try {
        const token = localStorage.getItem('accessToken')
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'

        const response = await axios.get(`${apiUrl}/projects/${targetProjectId}/realtime/metrics`, {
          headers: { Authorization: `Bearer ${token}` }
        })

        const data = response.data
        if (data.limits) {
          setMetrics({
            tier: data.tier || 'free',
            concurrentConnections: data.concurrentConnections || 0,
            monthlyMessages: data.monthlyMessages || 0,
            limits: data.limits
          })
          setLoading(false)
        }
      } catch (error) {
        console.error('Failed to fetch realtime metrics:', error)
      }
    }

    fetchMetrics()
    const interval = setInterval(fetchMetrics, 5000)

    return () => clearInterval(interval)
  }, [targetProjectId])

  const connPercentage = (metrics.concurrentConnections / metrics.limits.concurrentConnections) * 100
  const msgPercentage = (metrics.monthlyMessages / metrics.limits.messagesPerMonth) * 100

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.1 } }
  }

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 }
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-8"
    >
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="glass rounded-2xl border border-white/10 p-6 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-cyan-500/20 rounded-xl">
              <Activity className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-white/40 font-medium">Active Connections</p>
              <h3 className="text-3xl font-bold font-mono tracking-tight">{Math.floor(metrics.concurrentConnections)}</h3>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-white/40">Utilization</span>
              <span className={connPercentage > 80 ? 'text-red-400' : 'text-white/60'}>{connPercentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(connPercentage, 100)}%` }}
                className={`h-full ${connPercentage > 80 ? 'bg-red-500' : 'bg-cyan-500'}`}
              />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass rounded-2xl border border-white/10 p-6 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <MessageCircle className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-white/40 font-medium">Messages This Period</p>
              <h3 className="text-3xl font-bold font-mono tracking-tight">{metrics.monthlyMessages.toLocaleString()}</h3>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-white/40">Tier Cap</span>
              <span className="text-white/60">{metrics.limits.messagesPerMonth.toLocaleString()}</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(msgPercentage, 100)}%` }}
                className={`h-full ${msgPercentage > 80 ? 'bg-red-500' : 'bg-purple-500'}`}
              />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass rounded-2xl border border-white/10 p-6 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <Layers className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-white/40 font-medium">Plan Level</p>
              <h3 className="text-3xl font-bold capitalize tracking-tight">{metrics.tier}</h3>
            </div>
          </div>
          <div className="pt-2">
            <span className="px-2 py-1 bg-yellow-500/10 text-yellow-500 rounded-md text-[10px] font-bold uppercase tracking-wider border border-yellow-500/20">
              {metrics.tier === 'free' ? 'Upgrade to scale' : 'Premium Active'}
            </span>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Connection Insights */}
        <motion.div variants={itemVariants} className="glass rounded-3xl border border-white/10 overflow-hidden">
          <div className="px-8 py-6 border-b border-white/10 bg-white/5 flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Live Performance
            </h2>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-white/40 font-mono">Live Sync</span>
            </div>
          </div>
          <div className="p-8 space-y-8">
            <div>
              <div className="flex justify-between mb-4">
                <span className="text-sm text-white/60">Socket Reliability</span>
                <span className="text-sm text-green-400 font-bold">100.0%</span>
              </div>
              <div className="h-[60px] flex items-end gap-1">
                {[...Array(40)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ height: 2 }}
                    animate={{ height: Math.random() * 40 + 10 }}
                    transition={{ repeat: Infinity, duration: 1 + Math.random(), repeatType: 'reverse' }}
                    className="flex-1 bg-primary/20 rounded-full"
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1">Max Connections</p>
                <p className="text-xl font-bold font-mono">{metrics.limits.concurrentConnections}</p>
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1">Channel Limit</p>
                <p className="text-xl font-bold font-mono">{metrics.limits.channels === 999999 ? '∞' : metrics.limits.channels}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Upgrade Path */}
        <motion.div variants={itemVariants} className="glass rounded-3xl border border-white/10 overflow-hidden flex flex-col">
          <div className="px-8 py-6 border-b border-white/10 bg-white/5">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <ArrowUpRight className="w-5 h-5 text-primary" />
              Unlock Scaling
            </h2>
          </div>
          <div className="p-8 flex-1 flex flex-col">
            <div className="flex-1 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Pro Tier Scaling</h4>
                  <p className="text-sm text-white/40 leading-relaxed">
                    Scale from 5 to 100 concurrent connections and get 50x more messages per month.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  100 Connections
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  50K Messages/mo
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  999 Channels
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  Custom Domains
                </div>
              </div>
            </div>

            <button className="w-full mt-8 bg-primary hover:bg-primary-dark text-black font-bold py-4 rounded-2xl transition-all hover:scale-[1.02] shadow-[0_0_20px_rgba(59,130,246,0.3)]">
              Upgrade to Pro — $29/mo
            </button>
          </div>
        </motion.div>
      </div>

      {/* Notifications / Status */}
      <AnimatePresence>
        {(connPercentage > 80 || msgPercentage > 80) ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex gap-4 p-6 bg-red-500/10 border border-red-500/30 rounded-3xl"
          >
            <AlertCircle className="w-8 h-8 text-red-400 shrink-0" />
            <div>
              <p className="text-lg font-bold text-red-400">Quota Limit Warning</p>
              <p className="text-sm text-red-300/60 mt-1">
                Your project is currently consuming {Math.max(connPercentage, msgPercentage).toFixed(0)}% of its allocated resources.
                New connections may be rejected soon.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3 justify-center py-4 px-6 rounded-full border border-green-500/20 bg-green-500/5 text-green-400 text-sm font-medium"
          >
            <CheckCircle2 className="w-4 h-4" />
            All systems nominal. Delivering messages with sub-10ms latency.
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
