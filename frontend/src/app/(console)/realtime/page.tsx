'use client'

import React, { useEffect, useState } from 'react'
import {
  WifiOff,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Activity,
  MessageSquare,
  Eye,
  EyeOff,
  FileCode,
  Users,
  Terminal,
  BarChart3,
  Globe,
  Zap,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRealtime } from '@/context/RealtimeContext'
import { useRealtimeLogger } from '@/hooks/useRealtimeLogger'
import { realtimeLogger } from '@/lib/realtimeLogger'
import { useProject } from '@/context/ProjectContext'
import ChannelManager from '@/components/RealtimeConsole/ChannelManager'
import MessageTester from '@/components/RealtimeConsole/MessageTester'
import LogViewer from '@/components/RealtimeConsole/LogViewer'
import UsageMetrics from '@/components/RealtimeConsole/UsageMetrics'
import MultiChatSandbox from '@/components/RealtimeConsole/MultiChatSandbox'

export default function RealtimePage() {
  const { activeProject } = useProject()
  const {
    isConnected,
    isConnecting,
    error,
    quotaStatus,
    connect,
    disconnect,
  } = useRealtime()
  const { logs, clearLogs } = useRealtimeLogger()

  const [showToken, setShowToken] = useState(false)
  const [token, setToken] = useState('')
  const [projectId, setProjectId] = useState(activeProject?.id || '')
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'console' | 'logs' | 'metrics' | 'integration'>('console')

  useEffect(() => {
    setToken(localStorage.getItem('accessToken') || '')
    realtimeLogger.info('Realtime Console Initialized', 'connection')
  }, [])

  const handleConnect = async () => {
    if (isConnected) {
      disconnect()
      realtimeLogger.info('Disconnected from realtime server', 'connection')
      return
    }

    // Check if at connection limit
    if (quotaStatus && (quotaStatus.usage?.concurrent_connections >= quotaStatus.limits?.concurrent_connections)) {
      realtimeLogger.error(
        `Connection limit reached (${quotaStatus.usage.concurrent_connections}/${quotaStatus.limits.concurrent_connections})`,
        'connection'
      )
      return
    }

    try {
      realtimeLogger.info('Attempting to connect...', 'connection')
      await connect({
        url: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
        token,
        projectId,
      })
      realtimeLogger.success('Connected to realtime server', 'connection', {
        projectId,
      })
    } catch (err) {
      realtimeLogger.error(
        `Connection failed: ${err instanceof Error ? err.message : String(err)}`,
        'connection',
        err
      )
    }
  }

  const copyLogsToClipboard = () => {
    const logsText = logs
      .map(
        log =>
          `[${log.timestamp.toLocaleTimeString()}] ${log.level.toUpperCase()} (${log.source}): ${log.message}${log.data ? ` ${JSON.stringify(log.data)}` : ''
          }`
      )
      .join('\n')

    navigator.clipboard.writeText(logsText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const tabLabels = {
    console: { icon: MessageSquare, color: 'text-primary' },
    logs: { icon: Terminal, color: 'text-green-400' },
    metrics: { icon: BarChart3, color: 'text-purple-400' },
    integration: { icon: FileCode, color: 'text-yellow-400' },
    guide: { icon: Globe, color: 'text-cyan-400' },
  }

  const useCases = [
    {
      title: 'Live Chat & Messaging',
      icon: MessageSquare,
      color: 'text-blue-400',
      description: 'Build real-time chat rooms, direct messaging, or support widgets with sub-100ms latency.',
      example: 'Publish to chat:room_123 to reach all active participants instantly.'
    },
    {
      title: 'Collaborative Editing',
      icon: Zap,
      color: 'text-yellow-400',
      description: 'Sync cursors, document state, and simultaneous edits across multiple users gracefully.',
      example: 'Stream operation transformations (OT) or CRDT updates through dedicated edit channels.'
    },
    {
      title: 'Presence Tracking',
      icon: Users,
      color: 'text-purple-400',
      description: 'Monitor real-time occupancy. Know exactly who is online, typing, or idle in your application.',
      example: 'Automatically broadcast "heartbeat" events to presence:namespace to maintain accurate lists.'
    },
    {
      title: 'Live Notifications',
      icon: Activity,
      color: 'text-green-400',
      description: 'Deliver critical system alerts, transaction updates, or social notifications without refreshing.',
      example: 'Target user-specific channels like user_notify:{userId} for secure, private delivery.'
    },
    {
      title: 'Real-time Dashboards',
      icon: BarChart3,
      color: 'text-orange-400',
      description: 'Update charts, metrics, and stock tickers as soon as the data changes in your backend.',
      example: 'Hook database webhooks to the Realtime Engine to push row updates to the frontend.'
    },
    {
      title: 'Multiplayer Gaming',
      icon: Globe,
      color: 'text-cyan-400',
      description: 'Synchronize player positions, game states, and world events for low-latency gaming experiences.',
      example: 'Use private game instances (game:match_id) for isolated, high-performance broadcasts.'
    }
  ]

  return (
    <div className="max-w-[1000px] mx-auto space-y-4 pb-20 pt-4 px-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/30">
            <Zap className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">Realtime Engine</h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Low-Latency Event Mesh</p>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-tight ${isConnected ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-white/5 border-white/10 text-white/40'}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-white/20'}`} />
          {isConnected ? 'Active Session' : 'Offline'}
        </div>
      </div>

      {/* Connection Panel */}
      <div className="glass rounded-xl border border-white/10 p-3 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
          <Globe className="w-16 h-16 text-white" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-tight">Access Token</label>
            <div className="relative flex items-center">
              <input
                type={showToken ? 'text' : 'password'}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-primary/50 outline-none transition-all placeholder:text-white/10"
                placeholder="JWT_SECRET"
              />
              <button
                onClick={() => setShowToken(!showToken)}
                className="absolute right-2 p-1 text-white/20 hover:text-white transition-colors"
              >
                {showToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-tight">Project Context</label>
            <input
              type="text"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono focus:ring-1 focus:ring-primary/50 outline-none transition-all"
              placeholder="PID_12345"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleConnect}
              disabled={isConnecting || Boolean(quotaStatus && quotaStatus.percent_used?.connections && quotaStatus.percent_used.connections >= 100 && !isConnected)}
              className={`w-full py-1.5 rounded-lg font-bold text-xs transition-all transform active:scale-[0.98] ${isConnected
                ? 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20'
                : 'bg-white text-black hover:bg-gray-200'
                } disabled:opacity-50`}
            >
              {isConnecting ? '...' : isConnected ? 'Terminate' : 'Initialize Node'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 p-2 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-2">
            <AlertCircle className="w-3 h-3 text-red-500 mt-0.5" />
            <p className="text-[10px] text-red-300/80 font-medium">{error.message}</p>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isConnected ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Nav */}
            <div className="flex gap-1 p-1 bg-white/5 border border-white/10 rounded-lg max-w-fit">
              {Object.entries(tabLabels).map(([tab, { icon: TabIcon, color }]) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold transition-all uppercase tracking-tight ${activeTab === tab
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-white/30 hover:text-white/50'
                    }`}
                >
                  <TabIcon className={`w-3 h-3 ${activeTab === tab ? color : 'grayscale'}`} />
                  {tab}
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="min-h-[400px]">
              {activeTab === 'console' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <ChannelManager />
                    <MessageTester />
                  </div>
                  <div className="p-1 border border-white/10 rounded-xl bg-white/5">
                    <div className="px-3 py-1.5 bg-white/5 border-b border-white/10 rounded-t-lg flex items-center justify-between">
                      <h4 className="text-[10px] font-bold uppercase text-white/40">Multi-Channel Sandbox</h4>
                      <span className="text-[9px] text-primary bg-primary/10 px-1.5 py-px rounded border border-primary/20 font-bold">BETA</span>
                    </div>
                    <MultiChatSandbox />
                  </div>
                </motion.div>
              )}

              {activeTab === 'logs' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-xl border border-white/10 overflow-hidden flex flex-col h-[600px]">
                  <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02] flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-3.5 h-3.5 text-green-400" />
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live System Output</h3>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={copyLogsToClipboard} className="p-1.5 hover:bg-white/5 rounded text-white/30 hover:text-white transition-colors">
                        {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                      <button onClick={clearLogs} className="p-1.5 hover:bg-white/5 rounded text-white/30 hover:text-red-400 transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto font-mono text-[11px]">
                    <LogViewer logs={logs} />
                  </div>
                </motion.div>
              )}

              {activeTab === 'metrics' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <UsageMetrics projectId={projectId} />
                </motion.div>
              )}

              {activeTab === 'integration' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                    <pre className="text-[11px] font-mono text-cyan-400 overflow-x-auto">
                      {`// Initialize Connection
import { io } from "socket.io-client";

const socket = io("wss://api.cloudspak.com", {
  auth: { token: "SECRET", projectId: "${projectId}" }
});

// Join channel
socket.emit("subscribe:channel", { channel: "feed:global" });

// Listen for mesh broadcasts
socket.on("message:received", (payload) => {
  console.log("Mesh Event:", payload);
});`}
                    </pre>
                  </div>

                  <div className="p-4 bg-white/5 border border-white/10 rounded-xl">
                    <h4 className="text-[10px] font-bold text-white/40 uppercase mb-3">REST Hook (Publishing)</h4>
                    <pre className="text-[11px] font-mono text-green-400 overflow-x-auto whitespace-pre-wrap">
                      {`curl -X POST https://api.cloudspak.com/api/projects/${projectId}/realtime/publish \\
  -H "Authorization: Bearer TOKEN" \\
  -d '{"channel": "feed", "data": {"type": "ping"}}'`}
                    </pre>
                  </div>
                </motion.div>
              )}

              {activeTab === 'guide' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {useCases.map((uc, i) => (
                      <div key={i} className="glass p-4 rounded-xl border border-white/10 hover:border-white/20 transition-all flex flex-col h-full">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`p-1.5 rounded-lg bg-white/5 border border-white/5 ${uc.color}`}>
                            <uc.icon className="w-4 h-4" />
                          </div>
                          <h4 className="text-xs font-bold text-white uppercase tracking-tight">{uc.title}</h4>
                        </div>
                        <p className="text-[11px] text-white/60 mb-3 flex-grow">{uc.description}</p>
                        <div className="p-2 bg-black/40 rounded-lg border border-white/5">
                          <p className="text-[9px] font-mono text-primary truncate">{uc.example}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="guide-overview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Visual Call to Action */}
            <div className="relative p-12 text-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent overflow-hidden">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-primary/20 blur-[80px]" />
              <Globe className="w-12 h-12 text-white/10 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">Realtime Mesh Architecture</h2>
              <p className="text-sm text-white/40 max-w-lg mx-auto leading-relaxed">
                CloudSpak Realtime provides a sub-100ms event mesh for your applications. Connect once, broadcast everywhere, and scale to millions of concurrent sessions.
              </p>
            </div>

            {/* Quick Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {useCases.slice(0, 3).map((uc, i) => (
                <div key={i} className="p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/[0.07] transition-all">
                  <uc.icon className={`w-6 h-6 ${uc.color} mb-3`} />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">{uc.title}</h3>
                  <p className="text-[11px] text-white/50 leading-relaxed">{uc.description}</p>
                </div>
              ))}
            </div>

            {/* Steps */}
            <div className="flex flex-col md:flex-row gap-4">
              {[
                { step: '01', label: 'Auth', desc: 'Generate a JWT with Project Access' },
                { step: '02', label: 'Connect', desc: 'Establish persistent WSS handshake' },
                { step: '03', label: 'Listen', desc: 'Subscribe to logical mesh channels' },
              ].map((s, i) => (
                <div key={i} className="flex-1 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex gap-3 items-center">
                  <span className="text-xl font-black text-white/10 italic">{s.step}</span>
                  <div>
                    <h4 className="text-[10px] font-bold text-white uppercase">{s.label}</h4>
                    <p className="text-[10px] text-white/30">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
