'use client'

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react'
import CloudSpakRealtime, { ChatMessage, RealtimeClientConfig } from '@/lib/realtimeClient'
import { useAuth } from './AuthContext'
import { useProject } from './ProjectContext'

interface PresenceData {
    channel: string
    onlineCount: number
    members: string[]
}

interface QuotaStatus {
    tier: string
    limits: {
        concurrent_connections: number
        messages_per_month: number
        channels: number
        max_message_length: number
    }
    usage: {
        concurrent_connections: number
        monthly_messages: number
    }
    percent_used: {
        connections: number
        messages: number
    }
}

interface RealtimeContextType {
    isConnected: boolean
    isConnecting: boolean
    error: Error | null
    quotaStatus: QuotaStatus | null
    sendMessage: (channel: string, text: string, attachments?: string[]) => Promise<string>
    subscribe: (channel: string, callback: (data: ChatMessage) => void) => void
    unsubscribe: (channel: string) => void
    startTyping: (channel: string) => void
    stopTyping: (channel: string) => void
    connect: (config?: Partial<RealtimeClientConfig>) => Promise<void>
    disconnect: () => void
    getPresence: (channel?: string) => Promise<PresenceData | null>
    client: CloudSpakRealtime | null
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined)

export const RealtimeProvider = ({
    children,
    autoConnect = true
}: {
    children: ReactNode,
    autoConnect?: boolean
}) => {
    const { user } = useAuth()
    const { activeProject } = useProject()
    const [isConnected, setIsConnected] = useState(false)
    const [isConnecting, setIsConnecting] = useState(false)
    const [error, setError] = useState<Error | null>(null)
    const [quotaStatus, setQuotaStatus] = useState<QuotaStatus | null>(null)
    const clientRef = useRef<CloudSpakRealtime | null>(null)

    const disconnect = () => {
        if (clientRef.current) {
            clientRef.current.disconnect()
            clientRef.current = null
            setIsConnected(false)
            setIsConnecting(false)
        }
    }

    const connect = async (overrideConfig?: Partial<RealtimeClientConfig>) => {
        // If we're already connecting or connected, don't start again unless overriding
        if (isConnecting || (isConnected && !overrideConfig)) return

        const token = overrideConfig?.token || localStorage.getItem('accessToken') || ''
        const projectId = overrideConfig?.projectId || activeProject?.id || ''

        // Determine URL: priority to config, then env, then stripping /api from API URL, then default
        let url = overrideConfig?.url || process.env.NEXT_PUBLIC_REALTIME_URL
        if (!url && process.env.NEXT_PUBLIC_API_URL) {
            url = process.env.NEXT_PUBLIC_API_URL.replace(/\/api$/, '')
        }
        if (!url) {
            url = 'http://localhost:3000'
        }

        if (!token || !projectId) {
            const msg = 'Realtime connection requires token and projectId'
            console.warn(msg)
            if (overrideConfig) {
                throw new Error(msg)
            }
            return
        }

        setIsConnecting(true)
        setError(null)

        // Cleanup existing client if any
        if (clientRef.current) {
            clientRef.current.disconnect()
        }

        const client = new CloudSpakRealtime({
            url,
            token,
            projectId,
            ...overrideConfig
        })

        client.on('connected', () => {
            setIsConnected(true)
            setIsConnecting(false)
            setError(null)
        })

        client.on('disconnected', () => {
            setIsConnected(false)
            setIsConnecting(false)
        })

        client.on('error', (err) => {
            const errorObject = err instanceof Error ? err : new Error(err?.message || String(err))
            setError(errorObject)
            setIsConnecting(false)
        })

        client.on('quota:status', (status: QuotaStatus) => {
            setQuotaStatus(status)
        })

        try {
            await client.connect()
            clientRef.current = client
        } catch (err) {
            const errorObject = err instanceof Error ? err : new Error(String(err))
            setError(errorObject)
            setIsConnecting(false)
            throw errorObject
        }
    }

    useEffect(() => {
        if (autoConnect && user && activeProject?.id) {
            connect()
        }
        return () => {
            if (autoConnect) {
                disconnect()
            }
        }
    }, [user, activeProject?.id, autoConnect])

    const sendMessage = async (channel: string, text: string, attachments?: string[]) => {
        if (!clientRef.current) {
            if (user && activeProject?.id) {
                await connect()
                if (!clientRef.current) throw new Error('Realtime client not initialized after auto-connect attempt')
            } else {
                throw new Error('Realtime client not initialized and missing user/project for auto-connect')
            }
        }
        return clientRef.current.send(channel, text, attachments)
    }

    const subscribe = (channel: string, callback: (data: ChatMessage) => void) => {
        if (!clientRef.current) {
            console.warn('Attempted to subscribe without active connection')
            return
        }
        clientRef.current.subscribe(channel, callback)
    }

    const unsubscribe = (channel: string) => {
        if (!clientRef.current) return
        clientRef.current.unsubscribe(channel)
    }

    const startTyping = (channel: string) => {
        if (!clientRef.current) return
        clientRef.current.startTyping(channel)
    }

    const stopTyping = (channel: string) => {
        if (!clientRef.current) return
        clientRef.current.stopTyping(channel)
    }

    /**
     * Query presence data via REST API.
     * Decoupled from WebSocket – works even without a live connection.
     */
    const getPresence = useCallback(async (channel?: string): Promise<PresenceData | null> => {
        const projectId = activeProject?.id
        if (!projectId) return null

        try {
            const token = localStorage.getItem('accessToken')
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'
            const url = channel
                ? `${apiUrl}/projects/${projectId}/realtime/presence/${channel}`
                : `${apiUrl}/projects/${projectId}/realtime/presence`

            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` }
            })

            if (!res.ok) return null
            return await res.json()
        } catch {
            console.error('Failed to fetch presence data')
            return null
        }
    }, [activeProject?.id])

    return (
        <RealtimeContext.Provider
            value={{
                isConnected,
                isConnecting,
                error,
                quotaStatus,
                sendMessage,
                subscribe,
                unsubscribe,
                startTyping,
                stopTyping,
                connect,
                disconnect,
                getPresence,
                client: clientRef.current
            }}
        >
            {children}
        </RealtimeContext.Provider>
    )
}

export const useRealtime = () => {
    const context = useContext(RealtimeContext)
    if (context === undefined) {
        throw new Error('useRealtime must be used within a RealtimeProvider')
    }
    return context
}
