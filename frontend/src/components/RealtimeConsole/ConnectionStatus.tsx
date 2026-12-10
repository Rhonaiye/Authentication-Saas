'use client'

import React from 'react'
import { useRealtime } from '@/context/RealtimeContext'
import { Wifi, WifiOff, Activity } from 'lucide-react'

export default function ConnectionStatus() {
  const { isConnected, isConnecting, client } = useRealtime()

  const socketId = client?.getSocketId()

  return (
    <div className="glass rounded-2xl border border-white/10 p-6">
      <h2 className="text-lg font-bold mb-4">Connection Status</h2>

      <div className="space-y-4">
        {/* Status */}
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
          <span className="text-sm font-medium text-white/60">Status</span>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <>
                <Wifi className="w-4 h-4 text-green-400" />
                <span className="text-green-400 font-medium">Connected</span>
              </>
            ) : isConnecting ? (
              <>
                <Activity className="w-4 h-4 text-yellow-400 animate-spin" />
                <span className="text-yellow-400 font-medium">Connecting</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-red-400" />
                <span className="text-red-400 font-medium">Disconnected</span>
              </>
            )}
          </div>
        </div>

        {/* Socket ID */}
        {socketId && (
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
            <span className="text-sm font-medium text-white/60">Socket ID</span>
            <code className="text-xs font-mono bg-black/50 px-3 py-1 rounded text-white/80">
              {socketId.substring(0, 12)}...
            </code>
          </div>
        )}

        {/* Uptime */}
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
          <span className="text-sm font-medium text-white/60">Uptime</span>
          <span className="text-sm text-white/80">{isConnected ? 'Connected' : 'N/A'}</span>
        </div>
      </div>
    </div>
  )
}
