'use client'

import React, { useState, useEffect } from 'react'
import {
    Send,
    Paperclip,
    Smile,
    Hash,
    MessageCircle,
    AtSign,
    MoreHorizontal,
    Search,
    Wifi,
    WifiOff
} from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { apiSvc } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useParams } from 'next/navigation'
import { useRealtime } from '@/context/RealtimeContext'
import { realtimeLogger } from '@/lib/realtimeLogger'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function ChatPage() {
    const { user } = useAuth()
    const params = useParams()
    const projectId = params?.id as string
    const { isConnected, sendMessage, subscribe, startTyping, stopTyping } = useRealtime()

    const [messages, setMessages] = useState<any[]>([])
    const [newMessage, setNewMessage] = useState('')
    const [loading, setLoading] = useState(false)
    const [currentChannel, setCurrentChannel] = useState('chat:general')
    const [useRealtime_, setUseRealtime] = useState(false)

    const channels = [
        { name: 'general', channelId: 'chat:general' },
        { name: 'engineering', channelId: 'chat:engineering' },
        { name: 'announcements', channelId: 'chat:announcements' }
    ]

    // Setup realtime subscription
    useEffect(() => {
        if (!useRealtime_ || !isConnected) return

        realtimeLogger.info(`Subscribing to ${currentChannel}`, 'subscription')
        subscribe(currentChannel, (message) => {
            realtimeLogger.event('Message received on ' + currentChannel, {
                from: message.sender.email,
                content: message.content?.substring(0, 50)
            })
            setMessages(prev => [...prev, message])
        })
    }, [useRealtime_, isConnected, currentChannel, subscribe])

    // Fallback: Poll for messages if realtime is not enabled
    useEffect(() => {
        if (useRealtime_ || !projectId) return

        const fetchMessages = async () => {
            try {
                const res = await apiSvc.getChatMessages(projectId, {
                    resource: currentChannel.split(':')[1] || 'general',
                })
                setMessages(res.data)
            } catch (error) {
                console.error('Failed to fetch messages:', error)
            }
        }

        fetchMessages()
        const interval = setInterval(fetchMessages, 5000)
        return () => clearInterval(interval)
    }, [useRealtime_, projectId, currentChannel])

    const handleSendMessage = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        if (!newMessage.trim() || !projectId) return

        try {
            setLoading(true)

            if (useRealtime_ && isConnected) {
                // Send via realtime
                const msgId = await sendMessage(currentChannel, newMessage)
                realtimeLogger.success(`Message sent via realtime (ID: ${msgId})`, 'message')
                setMessages(prev => [...prev, {
                    id: msgId,
                    sender: { email: user?.email },
                    content: newMessage,
                    timestamp: new Date()
                }])
            } else {
                // Fallback to REST API
                await apiSvc.sendChatMessage(projectId, {
                    resource: currentChannel.split(':')[1] || 'general',
                    content: newMessage
                })
            }

            setNewMessage('')
        } catch (error) {
            realtimeLogger.error(`Failed to send message: ${error instanceof Error ? error.message : String(error)}`, 'message')
            console.error('Failed to send message:', error)
        } finally {
            setLoading(false)
            stopTyping(currentChannel)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendMessage()
        }
    }

    const handleChannelChange = (channelId: string) => {
        setCurrentChannel(channelId)
        setMessages([])
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setNewMessage(e.target.value)
        if (useRealtime_ && isConnected) {
            startTyping(currentChannel)
        }
    }

    return (
        <div className="h-[calc(100vh-8rem)] flex gap-8">
            {/* Thread Navigation */}
            <div className="w-80 glass rounded-[2rem] flex flex-col p-6 overflow-hidden">
                <div className="relative mb-6">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input
                        type="text"
                        placeholder="Search discussions..."
                        className="w-full bg-white/5 border border-white/5 rounded-xl py-2 pl-10 pr-4 text-xs focus:ring-1 focus:ring-primary outline-none"
                    />
                </div>

                {/* Realtime Toggle */}
                <div className="mb-6 p-3 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3">
                    <button
                        onClick={() => setUseRealtime(!useRealtime_)}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition-colors text-sm",
                            useRealtime_
                                ? "bg-primary/20 text-primary"
                                : "bg-white/5 text-white/60 hover:bg-white/10"
                        )}
                    >
                        {useRealtime_ ? (
                            <>
                                <Wifi className="w-4 h-4" />
                                Live
                            </>
                        ) : (
                            <>
                                <WifiOff className="w-4 h-4" />
                                Polling
                            </>
                        )}
                    </button>
                </div>

                <div className="flex-1 space-y-8 overflow-y-auto pr-2">
                    <div>
                        <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-white/20 mb-4 px-2">Channels</h4>
                        <div className="space-y-1">
                            {channels.map(c => (
                                <button
                                    key={c.channelId}
                                    onClick={() => handleChannelChange(c.channelId)}
                                    className={cn(
                                        "w-full text-left px-4 py-3 rounded-xl hover:bg-white/5 group flex items-center gap-3 transition-colors",
                                        currentChannel === c.channelId ? "bg-white/10" : ""
                                    )}
                                >
                                    <Hash className={cn("w-4 h-4", currentChannel === c.channelId ? "text-primary" : "text-white/20 group-hover:text-primary")} />
                                    <span className={cn("text-sm font-medium", currentChannel === c.channelId ? "text-white" : "text-white/60 group-hover:text-white")}>{c.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 glass rounded-[2rem] flex flex-col overflow-hidden relative">
                {/* Header */}
                <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                            <Hash className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold">{currentChannel.split(':')[1] || 'Chat'}</h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                                    {useRealtime_ ? '🔴 Real-time' : '⏱️ Polling'} · {messages.length} messages
                                </p>
                                {useRealtime_ && (
                                    <div className={cn(
                                        "w-2 h-2 rounded-full",
                                        isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"
                                    )} />
                                )}
                            </div>
                        </div>
                    </div>
                    <button className="p-2 hover:bg-white/5 rounded-xl">
                        <MoreHorizontal className="w-6 h-6 text-white/40" />
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 p-8 overflow-y-auto space-y-8 flex flex-col-reverse">
                    {messages.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-white/40 h-full py-20">
                            <MessageCircle className="w-12 h-12 mb-4 opacity-50" />
                            <p className="text-sm font-medium">No messages yet. Start the conversation!</p>
                        </div>
                    ) : (
                        [...messages].reverse().map((msg: any) => {
                            const isSelf = msg.sender?.email === user?.email || msg.sender === user?.id
                            const time = new Date(msg.timestamp || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

                            return (
                                <div key={msg.id || Math.random()} className={cn(
                                    "flex items-start gap-4",
                                    isSelf ? "flex-row-reverse" : "flex-row"
                                )}>
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-xs font-bold uppercase tracking-widest shrink-0">
                                        {isSelf ? user?.name?.[0] : 'U'}
                                    </div>
                                    <div className={cn("max-w-md", isSelf ? "items-end" : "items-start")}>
                                        <div className={cn("flex items-center gap-3 mb-1", isSelf && "flex-row-reverse")}>
                                            <span className="text-xs font-bold">{isSelf ? (user?.name || 'You') : msg.sender?.email || 'User'}</span>
                                            <span className="text-[10px] text-white/20 font-medium">{time}</span>
                                        </div>
                                        <div className={cn(
                                            "p-4 rounded-2xl text-sm leading-relaxed",
                                            isSelf ? "bg-primary text-black font-medium" : "bg-white/5 text-white/80"
                                        )}>
                                            {msg.content}
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>

                {/* Input Area */}
                <div className="p-6">
                    <div className="glass bg-white/5 border border-white/10 rounded-2xl p-4 shadow-2xl">
                        <textarea
                            rows={1}
                            value={newMessage}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder="Type a message..."
                            className="w-full bg-transparent resize-none outline-none text-sm p-2 mb-4"
                        />
                        <div className="flex items-center justify-between pt-2 border-t border-white/5">
                            <div className="flex gap-2">
                                <button className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors">
                                    <Paperclip className="w-5 h-5" />
                                </button>
                                <button className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors">
                                    <AtSign className="w-5 h-5" />
                                </button>
                                <button className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors">
                                    <Smile className="w-5 h-5" />
                                </button>
                            </div>
                            <button
                                onClick={handleSendMessage}
                                disabled={loading || !newMessage.trim()}
                                className="button-primary p-3 rounded-xl text-black disabled:opacity-50"
                            >
                                <Send className="w-5 h-5 fill-current" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
