'use client'

import React, { useState } from 'react'
import { useRealtime } from '@/context/RealtimeContext'
import { Plus, X, Check } from 'lucide-react'
import { realtimeLogger } from '@/lib/realtimeLogger'

export default function ChannelManager() {
  const { subscribe, unsubscribe, isConnected } = useRealtime()
  const [channels, setChannels] = useState<string[]>([])
  const [newChannel, setNewChannel] = useState('')

  const handleSubscribe = () => {
    if (!newChannel.trim()) return
    if (channels.includes(newChannel)) {
      realtimeLogger.warning(`Already subscribed to ${newChannel}`, 'subscription')
      return
    }

    try {
      subscribe(newChannel, (message) => {
        realtimeLogger.event(`Message received on ${newChannel}`, {
          channel: newChannel,
          messageId: message.id,
          sender: message.sender.email,
          content: message.content.substring(0, 50) + '...',
        })
      })
      setChannels([...channels, newChannel])
      realtimeLogger.success(`Subscribed to ${newChannel}`, 'subscription')
      setNewChannel('')
    } catch (error) {
      realtimeLogger.error(
        `Failed to subscribe: ${error instanceof Error ? error.message : String(error)}`,
        'subscription'
      )
    }
  }

  const handleUnsubscribe = (channel: string) => {
    try {
      unsubscribe(channel)
      setChannels(channels.filter(c => c !== channel))
      realtimeLogger.success(`Unsubscribed from ${channel}`, 'subscription')
    } catch (error) {
      realtimeLogger.error(
        `Failed to unsubscribe: ${error instanceof Error ? error.message : String(error)}`,
        'subscription'
      )
    }
  }

  return (
    <div className="glass rounded-xl border border-white/10 overflow-hidden">
      <div className="px-5 py-3 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          Channel Subscriptions
        </h2>
      </div>

      <div className="p-5 space-y-6">
        {/* Add Channel */}
        <div className="space-y-3">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-white/30">New Subscription</label>
          <div className="flex gap-3">
            <input
              type="text"
              value={newChannel}
              onChange={(e) => setNewChannel(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSubscribe()}
              placeholder="e.g., chat:general"
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono focus:ring-1 focus:ring-primary/50 outline-none placeholder:text-white/10 transition-all"
              disabled={!isConnected}
            />
            <button
              onClick={handleSubscribe}
              disabled={!isConnected || !newChannel.trim()}
              className="px-5 py-2 bg-primary text-black font-bold rounded-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-2 text-xs shadow-[0_0_15px_rgba(59,130,246,0.2)]"
            >
              <Plus className="w-4 h-4" />
              Join
            </button>
          </div>
        </div>

        {/* Subscribed Channels */}
        <div className="space-y-3">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-white/30">Active Listeners</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {channels.length === 0 ? (
              <div className="col-span-full py-6 border border-dashed border-white/10 rounded-lg flex items-center justify-center">
                <p className="text-white/20 text-[10px] uppercase tracking-widest font-bold">No active subscriptions</p>
              </div>
            ) : (
              channels.map((channel) => (
                <div
                  key={channel}
                  className="flex items-center justify-between p-3 bg-white/[0.03] border border-white/5 rounded-lg group hover:bg-white/[0.06] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center">
                      <Check className="w-3 h-3 text-green-400" />
                    </div>
                    <code className="text-xs font-mono text-white/80">{channel}</code>
                  </div>
                  <button
                    onClick={() => handleUnsubscribe(channel)}
                    className="p-1.5 hover:bg-red-500/10 rounded-md text-white/20 hover:text-red-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Channel Patterns */}
        <div className="p-4 bg-gradient-to-br from-white/5 to-transparent rounded-lg border border-white/5">
          <p className="text-[9px] font-bold text-primary mb-2 uppercase tracking-wider">Protocol Documentation</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] text-white/40 font-mono">
            <div className="flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="text-primary/40">#</span> chat:*
            </div>
            <div className="flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="text-primary/40">#</span> presence:*
            </div>
            <div className="flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="text-primary/40">#</span> stream:*
            </div>
            <div className="flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="text-primary/40">#</span> system:*
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
