'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Plus, X, Send, User, MessageSquare, AlertCircle } from 'lucide-react'
import CloudSpakRealtime, { ChatMessage } from '@/lib/realtimeClient'
import { useProject } from '@/context/ProjectContext'

interface SimulatedClient {
    id: string
    name: string
    client: CloudSpakRealtime | null
    connected: boolean
    messages: ChatMessage[]
    error: string | null
}

export default function MultiChatSandbox() {
    const { activeProject } = useProject()
    const [clients, setClients] = useState<SimulatedClient[]>([])
    const [channel, setChannel] = useState('chat:sandbox')
    const [globalToken, setGlobalToken] = useState('')

    // Auto-fill token from localStorage on mount
    useEffect(() => {
        setGlobalToken(localStorage.getItem('accessToken') || '')
    }, [])

    const addClient = async () => {
        if (!activeProject?.id || !globalToken) {
            alert('Missing Project ID or Auth Token. Ensure you are logged in.')
            return
        }

        const clientId = `client_${Math.random().toString(36).substr(2, 6)}`
        const newClient: SimulatedClient = {
            id: clientId,
            name: `Test User ${clients.length + 1}`,
            client: null,
            connected: false,
            messages: [],
            error: null
        }

        setClients(prev => [...prev, newClient])

        // Initialize connection
        try {
            const rtClient = new CloudSpakRealtime({
                url: process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:3000',
                token: globalToken,
                projectId: activeProject.id
            })

            rtClient.on('connected', () => {
                setClients(prev => prev.map(c =>
                    c.id === clientId ? { ...c, connected: true, client: rtClient, error: null } : c
                ))
                // Auto-subscribe to the shared sandbox channel
                rtClient.subscribe(channel, (msg) => {
                    setClients(prev => prev.map(c => {
                        if (c.id === clientId) {
                            return { ...c, messages: [...c.messages, msg] }
                        }
                        return c
                    }))
                })
            })

            rtClient.on('error', (err) => {
                setClients(prev => prev.map(c =>
                    c.id === clientId ? { ...c, connected: false, error: err?.message || 'Connection error' } : c
                ))
            })

            rtClient.on('disconnected', () => {
                setClients(prev => prev.map(c =>
                    c.id === clientId ? { ...c, connected: false } : c
                ))
            })

            await rtClient.connect()
        } catch (error) {
            setClients(prev => prev.map(c =>
                c.id === clientId ? { ...c, error: error instanceof Error ? error.message : 'Failed to connect' } : c
            ))
        }
    }

    const removeClient = (id: string) => {
        setClients(prev => {
            const clientToRemove = prev.find(c => c.id === id)
            if (clientToRemove?.client) {
                clientToRemove.client.disconnect()
            }
            return prev.filter(c => c.id !== id)
        })
    }

    // Cleanup all clients on unmount
    useEffect(() => {
        return () => {
            clients.forEach(c => {
                if (c.client) c.client.disconnect()
            })
        }
    }, [])

    return (
        <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-purple-500/5 to-blue-500/5 rounded-xl border border-white/10">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-sm font-bold flex items-center gap-2 uppercase tracking-tight">
                            <MessageSquare className="w-4 h-4 text-primary" />
                            Multi-Chat Sandbox
                        </h2>
                        <p className="text-[10px] text-white/40 mt-1 max-w-2xl">
                            Simulate multiple users connecting simultaneously to the same channel.
                        </p>
                    </div>
                    <button
                        onClick={addClient}
                        className="bg-white text-black px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap hover:bg-gray-200 transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" /> Simulation +1
                    </button>
                </div>

                <div className="flex items-center gap-3 p-2.5 bg-black/20 rounded-lg border border-white/5 mb-4">
                    <div className="flex-1">
                        <label className="block text-[9px] font-bold text-white/30 uppercase tracking-widest mb-0.5">Test Channel</label>
                        <input
                            type="text"
                            value={channel}
                            onChange={(e) => setChannel(e.target.value)}
                            disabled={clients.length > 0}
                            className="w-full bg-transparent border-none p-0 text-xs text-white font-mono focus:ring-0"
                        />
                    </div>
                    {clients.length > 0 && (
                        <span className="text-[9px] text-yellow-500 font-bold bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20">
                            LOCK ACTIVE
                        </span>
                    )}
                </div>

                {clients.length === 0 ? (
                    <div className="text-center py-10 border border-dashed border-white/10 rounded-xl bg-black/20">
                        <User className="w-8 h-8 text-white/10 mx-auto mb-2" />
                        <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider">No active simulations</h3>
                        <p className="text-[10px] text-white/20">Click Simulation +1 to start testing</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {clients.map(client => (
                            <ClientWindow
                                key={client.id}
                                clientData={client}
                                onRemove={() => removeClient(client.id)}
                                channel={channel}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

function ClientWindow({ clientData, onRemove, channel }: { clientData: SimulatedClient, onRemove: () => void, channel: string }) {
    const [msgText, setMsgText] = useState('')
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [clientData.messages])

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!msgText.trim() || !clientData.client || !clientData.connected) return

        try {
            await clientData.client.send(channel, msgText)
            setMsgText('')
        } catch (error) {
            console.error('Send failed:', error)
        }
    }

    const isRateLimited = clientData.error?.includes('limit')

    return (
        <div className={`flex flex-col h-[300px] rounded-lg border overflow-hidden ${isRateLimited ? 'border-red-500/50 bg-red-500/5' : 'border-white/10 bg-black/40'}`}>
            {/* Header */}
            <div className="h-10 border-b border-white/10 flex items-center justify-between px-3 bg-white/5">
                <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${clientData.connected ? 'bg-green-500' : isRateLimited ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'}`} />
                    <span className="text-[10px] font-bold uppercase truncate max-w-[100px] text-white/60" title={clientData.name}>
                        {clientData.name}
                    </span>
                </div>
                <button onClick={onRemove} className="text-white/20 hover:text-red-400 transition-colors p-1">
                    <X className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Error Banner */}
            {clientData.error && (
                <div className="bg-red-500/10 border-b border-red-500/20 p-1.5 flex items-start gap-1.5 text-[9px] text-red-400 font-bold uppercase">
                    <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                    <span>{clientData.error}</span>
                </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-none">
                {clientData.messages.map((msg, i) => {
                    return (
                        <div key={i} className="flex flex-col bg-white/5 rounded-lg rounded-tl-none p-2 max-w-[95%] border border-white/5">
                            <span className="text-[9px] text-primary/60 font-bold mb-0.5 truncate">{msg.sender.email}</span>
                            <span className="text-[11px] text-white/80 break-words leading-tight">{msg.content}</span>
                        </div>
                    )
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSend} className="p-2 border-t border-white/10 bg-white/5 flex gap-1.5">
                <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Message..."
                    disabled={!clientData.connected}
                    className="flex-1 bg-black/30 border border-white/5 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-primary/50 disabled:opacity-50"
                />
                <button
                    type="submit"
                    disabled={!clientData.connected || !msgText.trim()}
                    className="bg-primary/10 text-primary hover:bg-primary/20 p-1 rounded disabled:opacity-50 transition-colors"
                >
                    <Send className="w-3.5 h-3.5" />
                </button>
            </form>
        </div>
    )
}
