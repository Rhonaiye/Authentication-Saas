'use client'

import React, { useState, useEffect } from 'react'
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiHistoryLine,
  RiArrowRightSLine,
  RiTerminalBoxLine,
  RiPulseLine,
  RiGlobalLine,
  RiSignalTowerLine,
  RiArrowUpSLine,
  RiArrowDownSLine
} from 'react-icons/ri'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import Link from 'next/link'

const StatItem = ({ label, value, trend, icon: Icon, color }: any) => (
  <div className="v-card flex flex-col justify-between group v-card-hover">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-2 rounded-xl bg-white/5 border border-white/10 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-tight ${trend > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {trend > 0 ? <RiArrowUpSLine /> : <RiArrowDownSLine />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <p className="text-mono-label">{label}</p>
      <h4 className="text-2xl font-display font-bold text-white mt-1">{value}</h4>
    </div>
  </div>
)

export default function Dashboard() {
  const { projects, activeProject, loading, setActiveProject } = useProject()
  const [analytics, setAnalytics] = useState<any>(null)
  const [logs, setLogs] = useState<any[]>([])
  const [globalStats, setGlobalStats] = useState<any>(null)

  useEffect(() => {
    const fetchGlobalData = async () => {
      try {
        const res = await apiSvc.getGlobalAnalytics()
        setGlobalStats(res.data.summary)
        setLogs(res.data.recent_logs || [])
      } catch (err) {
        console.error('Failed to fetch global analytics:', err)
      }
    }

    const fetchProjectData = async () => {
      if (!activeProject?.id) {
        fetchGlobalData()
        return
      }
      try {
        const res = await apiSvc.getProjectAnalytics(activeProject.id)
        setAnalytics(res.data)
        setLogs(res.data.recent_logs || [])
      } catch (err) {
        console.error('Failed to fetch project analytics:', err)
      }
    }

    fetchProjectData()
  }, [activeProject?.id])

  const stats = activeProject ? analytics?.summary : globalStats

  return (
    <div className="max-w-8xl max-sm:pt-5 space-y-12">
      {/* Header Area */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-white leading-none">
              Dashboard
            </h1>
            <p className="text-gray-500 text-sm mt-3 max-w-lg leading-relaxed lowercase">
              monitor your projects, traffic, and system status from one place.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/docs" className="button-secondary">
            Docs
          </Link>
          <Link href="/dashboard/projects/new" className="button-primary flex items-center gap-2">
            <RiAddLine className="w-4 h-4" /> New Project
          </Link>
        </div>
      </header>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatItem
          label="Requests (24h)"
          value={stats?.requests_24h ?? '--'}
          trend={stats?.trend_percent}
          icon={RiPulseLine}
          color="text-blue-400"
        />
        <StatItem
          label={activeProject ? "Resources" : "Total Projects"}
          value={activeProject ? stats?.resources_count : projects.length}
          icon={RiTerminalBoxLine}
          color="text-emerald-400"
        />
        <StatItem
          label="Avg Latency"
          value={stats?.avg_latency ? `${stats.avg_latency}ms` : '--'}
          icon={RiSignalTowerLine}
          color="text-purple-400"
        />
        <StatItem
          label="Environment"
          value={activeProject ? "Production" : "Global"}
          icon={RiGlobalLine}
          color="text-blue-400"
        />
      </div>

      {/* Main Content: Projects & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Project Explorer */}
        <div className="lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-mono-label text-white !tracking-widest capitalize">
              {activeProject ? `Deployments in ${activeProject.name}` : 'Your Projects'}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode="popLayout">
              {loading ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="v-card h-32 animate-pulse" />
                ))
              ) : projects.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="v-card border-dashed flex flex-col items-center justify-center py-24 text-center"
                >
                  <RiTerminalBoxLine className="w-12 h-12 text-[#222] mb-6" />
                  <p className="text-gray-500 font-medium lowercase">no projects found in this workspace.</p>
                  <Link href="/dashboard/projects/new" className="text-blue-400 font-bold text-xs mt-4 uppercase tracking-widest hover:underline">create a project</Link>
                </motion.div>
              ) : (
                projects.map((project, idx) => (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Link
                      href="/project-settings"
                      onClick={() => setActiveProject(project)}
                      className={`v-card v-card-hover group flex flex-col sm:flex-row sm:items-center justify-between gap-6 ${activeProject?.id === project.id ? 'border-blue-500/50 bg-blue-500/5' : ''}`}
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-white/20 transition-all">
                          <span className="text-xl font-bold text-white uppercase">{project.name?.[0]}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-white text-lg group-hover:text-blue-400 transition-colors">{project.name}</h4>
                            <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase tracking-[0.2em] font-black">Live</span>
                          </div>
                          <p className="text-[11px] text-[#555] font-mono tracking-tight uppercase">id: {project.id}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-8 justify-between sm:justify-end">
                        <div className="hidden sm:block text-right">
                          <p className="text-mono-label !text-[10px] capitalize">Status</p>
                          <p className="text-xs font-bold text-white mt-1 capitalize">Online</p>
                        </div>
                        <RiArrowRightSLine className="w-6 h-6 text-[#222] group-hover:text-white group-hover:translate-x-1 transition-all" />
                      </div>
                    </Link>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Quick Actions */}
          <div className="space-y-4 pt-6">
            <h3 className="text-mono-label text-white !tracking-widest capitalize">Quick Actions</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Create Resource', icon: RiAddLine, href: '/resources' },
                { label: 'View Logs', icon: RiHistoryLine, href: '/logs' },
                { label: 'Key Setup', icon: RiTerminalBoxLine, href: '/project-settings' },
                { label: 'New Project', icon: RiAddLine, href: '/dashboard/projects/new' },
              ].map((action, i) => (
                <Link key={i} href={action.href} className="v-card !p-4 flex flex-col items-center justify-center gap-3 text-center v-card-hover group">
                  <action.icon className="w-5 h-5 text-gray-400 group-hover:text-blue-400 transition-colors" />
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{action.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Insights & Operations */}
        <div className="lg:col-span-4 space-y-8">
          {/* Logs Feed */}
          <div className="v-card !p-0 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-mono-label text-white capitalize">Activity Feed</h3>
              <RiHistoryLine className="text-[#333] w-4 h-4" />
            </div>
            <div className="p-0 max-h-[400px] overflow-y-auto">
              {logs.length > 0 ? (
                logs.map((log, i) => (
                  <div key={i} className="p-4 border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors flex items-start gap-4 group">
                    <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${log.status_code >= 400 ? 'bg-red-500' : 'bg-blue-500'}`} />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-gray-300 group-hover:text-blue-400 transition-colors uppercase">
                          {log.method} <span className="text-gray-600 ml-1">{log.path}</span>
                        </span>
                        <span className={`text-[9px] font-mono px-1 rounded ${log.status_code >= 400 ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                          {log.status_code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[9px] text-gray-600 font-mono uppercase tracking-tight">
                        <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                        <span>•</span>
                        <span>{log.duration_ms}ms</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center">
                  <p className="text-[11px] text-[#444] lowercase">no recent activity recorded.</p>
                </div>
              )}
            </div>
            <Link href="/logs" className="block w-full text-center py-4 bg-white/[0.02] border-t border-white/5 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#444] hover:text-white hover:bg-white/5 transition-all capitalize">
              Full Analytics &rarr;
            </Link>
          </div>

          {/* Quick Access */}
          <div className="space-y-4">
            <p className="text-mono-label px-2 capitalize">Manage Workspace</p>
            <div className="space-y-2">
              <Link href="/billing" className="v-card !p-4 !rounded-xl flex items-center justify-between group v-card-hover">
                <span className="text-[12px] font-bold text-[#666] group-hover:text-white transition-colors uppercase tracking-widest capitalize">Billing</span>
                <RiArrowRightUpLine className="w-4 h-4 text-[#222] group-hover:text-blue-400 transition-colors" />
              </Link>
              <Link href="/settings" className="v-card !p-4 !rounded-xl flex items-center justify-between group v-card-hover">
                <span className="text-[12px] font-bold text-[#666] group-hover:text-white transition-colors uppercase tracking-widest capitalize">Settings</span>
                <RiArrowRightUpLine className="w-4 h-4 text-[#222] group-hover:text-blue-400 transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}