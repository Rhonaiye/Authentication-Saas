'use client'

import React, { useEffect, useRef, useState } from 'react'
import { LogEntry } from '@/lib/realtimeLogger'

interface LogViewerProps {
  logs: LogEntry[]
}

const levelColors = {
  info: 'text-blue-400',
  success: 'text-green-400',
  warning: 'text-yellow-400',
  error: 'text-red-400',
  debug: 'text-white/50',
  event: 'text-purple-400',
}

const sourceColors = {
  connection: 'bg-blue-500/10 text-blue-400',
  message: 'bg-green-500/10 text-green-400',
  subscription: 'bg-purple-500/10 text-purple-400',
  limit: 'bg-red-500/10 text-red-400',
  error: 'bg-red-500/10 text-red-400',
  event: 'bg-cyan-500/10 text-cyan-400',
}

export default function LogViewer({ logs }: LogViewerProps) {
  const endRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const [filter, setFilter] = useState<string | null>(null)

  useEffect(() => {
    if (autoScroll && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const filteredLogs = filter ? logs.filter(log => log.level === filter || log.source === filter) : logs

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className="flex gap-1.5 flex-wrap">
        <button
          onClick={() => setFilter(null)}
          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded transition-colors ${filter === null
              ? 'bg-primary text-black'
              : 'bg-white/5 text-white/40 hover:bg-white/10'
            }`}
        >
          All ({logs.length})
        </button>

        {['info', 'success', 'warning', 'error', 'debug', 'event'].map((level) => {
          const count = logs.filter(log => log.level === level).length
          return count > 0 ? (
            <button
              key={level}
              onClick={() => setFilter(level)}
              className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded transition-colors ${filter === level
                  ? 'bg-primary text-black'
                  : 'bg-white/5 text-white/40 hover:bg-white/10'
                }`}
            >
              {level} ({count})
            </button>
          ) : null
        })}

        <div className="ml-auto flex items-center gap-1.5">
          <label className="text-[10px] font-bold uppercase text-white/40 flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="w-3 h-3 rounded bg-white/10 border-white/10"
            />
            Auto-scroll
          </label>
        </div>
      </div>

      {/* Log Display */}
      <div className="bg-black/30 border border-white/5 rounded-lg overflow-hidden flex flex-col h-80">
        <div className="flex-1 overflow-y-auto p-3 space-y-1 font-mono text-[10px]">
          {filteredLogs.length === 0 ? (
            <div className="flex items-center justify-center h-full text-white/20 uppercase tracking-widest font-bold">
              {logs.length === 0 ? 'No logs yet' : 'No matches'}
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="flex gap-3 p-1 hover:bg-white/5 rounded group leading-tight">
                <span className="text-white/20 shrink-0 w-16">
                  {log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>

                <span className={`font-bold shrink-0 w-10 ${levelColors[log.level as keyof typeof levelColors]}`}>
                  {log.level.toUpperCase()}
                </span>

                <span
                  className={`px-1.5 py-0 rounded text-[9px] font-bold uppercase shrink-0 ${sourceColors[log.source as keyof typeof sourceColors]
                    }`}
                >
                  {log.source}
                </span>

                <span className="text-white/60 flex-1 break-all">{log.message}</span>

                {log.data && (
                  <span className="text-white/20 italic cursor-help group-hover:text-white/40 max-w-xs truncate">
                    {JSON.stringify(log.data).substring(0, 50)}
                  </span>
                )}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  )
}
