'use client'

import React, { useState } from 'react'
import { useRealtime } from '@/context/RealtimeContext'
import { Send, AlertCircle } from 'lucide-react'
import { realtimeLogger } from '@/lib/realtimeLogger'

export default function MessageTester() {
  const { sendMessage, startTyping, stopTyping, isConnected } = useRealtime()
  const [channel, setChannel] = useState('chat:test-room')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [messages, setMessages] = useState<any[]>([])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || !isConnected) return

    try {
      setSending(true)
      realtimeLogger.debug(`Sending message: "${message}"`, 'message', { channel })

      const messageId = await sendMessage(channel, message)

      realtimeLogger.success(`Message sent (ID: ${messageId})`, 'message', {
        channel,
        messageId,
        length: message.length,
      })

      setMessages([
        ...messages,
        {
          id: messageId,
          channel,
          text: message,
          sent: true,
          timestamp: new Date(),
        },
      ])

      setMessage('')
    } catch (error) {
      realtimeLogger.error(
        `Failed to send: ${error instanceof Error ? error.message : String(error)}`,
        'message'
      )
    } finally {
      setSending(false)
      stopTyping(channel)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value)
    if (!isConnected) return

    if (e.target.value.trim()) {
      startTyping(channel)
    }
  }

  return (
    <div className="glass rounded-xl border border-white/10 overflow-hidden">
      <div className="px-5 py-3 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Send className="w-4 h-4 text-primary" />
          Message Orchestrator
        </h2>
      </div>

      <div className="p-5 space-y-6">
        {/* Channel Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40">Target Channel</label>
            <input
              type="text"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono focus:ring-1 focus:ring-primary outline-none"
              placeholder="chat:room-1"
            />
          </div>
          <p className="text-[10px] text-white/20 italic pb-2">
            Broadcasting will reach all listeners.
          </p>
        </div>

        {/* Message Log */}
        <div className="relative group">
          <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
          <div className="mb-2 max-h-48 overflow-y-auto bg-black/40 rounded-xl p-4 border border-white/5 space-y-3 font-mono scrollbar-hide">
            {messages.length === 0 ? (
              <div className="h-16 flex items-center justify-center">
                <p className="text-white/10 text-[10px] uppercase tracking-widest font-bold">No active transmissions</p>
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map((msg, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-[10px] group/msg">
                    <span className="text-white/20 whitespace-nowrap">{msg.timestamp.toLocaleTimeString()}</span>
                    <span className="text-primary opacity-40">::</span>
                    <span className="text-white/80 break-words leading-relaxed">{msg.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Message Composer */}
        <form onSubmit={handleSendMessage} className="space-y-4">
          <textarea
            value={message}
            onChange={handleInputChange}
            placeholder="Payload data (JSON or plaintext)..."
            disabled={!isConnected || sending}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono focus:ring-1 focus:ring-primary/50 outline-none disabled:opacity-50 resize-none h-24 transition-all"
          />

          {message.length > 5000 && (
            <div className="flex gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-[10px] text-red-400 font-medium">Payload exceeds standard buffer (5000 chars)</p>
            </div>
          )}

          <button
            type="submit"
            disabled={!isConnected || !message.trim() || sending || message.length > 5000}
            className="w-full py-3 bg-primary text-black font-bold rounded-lg transition-all hover:scale-[1.01] hover:shadow-[0_0_15px_rgba(59,130,246,0.2)] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2 text-xs"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Broadcasting...' : 'Publish to Edge'}
          </button>
        </form>
      </div>
    </div>
  )
}
