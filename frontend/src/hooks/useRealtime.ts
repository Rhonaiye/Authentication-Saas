'use client'

import { useEffect, useState, useRef } from 'react'
import { useRealtime as useRealtimeContext } from '@/context/RealtimeContext'

export interface RealtimeStreamData {
  newData: any[]
  isConnected: boolean
  lastUpdate: Date | null
  metrics?: any
}

/**
 * Hook to subscribe to analytics metrics updates
 * Returns new requests and metrics updates as they arrive
 */
export function useAnalyticsStream(projectId: string | null): RealtimeStreamData {
  const context = useRealtimeContext()
  const [newData, setNewData] = useState<any[]>([])
  const [isConnected, setIsConnected] = useState(context.isConnected)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [metrics, setMetrics] = useState<any>(null)

  useEffect(() => {
    if (!projectId || !context?.client) {
      return
    }

    const room = `metrics:project-${projectId}`

    // Subscribe to the channel via Socket.io directly (join room)
    try {
      context.client.client?.emit('subscribe:channel', { channel: room }, (response: { success: boolean }) => {
        if (response.success) {
          console.log(`[Realtime] Subscribed to ${room}`)
        } else {
          console.warn(`[Realtime] Failed to subscribe to ${room}`)
        }
      })
    } catch (err) {
      console.warn('Failed to subscribe to analytics channel:', err)
    }

    // Listen for new request events
    const handleNewRequest = (data: any) => {
      setNewData(prev => {
        const updated = [data, ...prev]
        return updated.slice(0, 50)
      })
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    // Listen for metrics updates
    const handleMetricsUpdate = (data: any) => {
      setMetrics(data)
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    context.client.on('analytics:new-request', handleNewRequest)
    context.client.on('analytics:metrics-update', handleMetricsUpdate)

    return () => {
      try {
        context.client?.client?.emit('unsubscribe:channel', { channel: room })
      } catch (err) {
        console.warn('Failed to unsubscribe from analytics channel:', err)
      }
    }
  }, [projectId, context?.client])

  // Sync connection status from context
  useEffect(() => {
    setIsConnected(context.isConnected)
  }, [context.isConnected])

  return { newData, isConnected, lastUpdate, metrics }
}

/**
 * Hook to subscribe to audit log updates
 * Returns new log entries as they are created
 */
export function useAuditLogStream(projectId: string | null): RealtimeStreamData {
  const context = useRealtimeContext()
  const [newData, setNewData] = useState<any[]>([])
  const [isConnected, setIsConnected] = useState(context.isConnected)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  useEffect(() => {
    if (!projectId || !context?.client) {
      return
    }

    const room = `logs:project-${projectId}`

    // Subscribe to the channel via Socket.io directly (join room)
    try {
      context.client.client?.emit('subscribe:channel', { channel: room }, (response: { success: boolean }) => {
        if (response.success) {
          console.log(`[Realtime] Subscribed to ${room}`)
        } else {
          console.warn(`[Realtime] Failed to subscribe to ${room}`)
        }
      })
    } catch (err) {
      console.warn('Failed to subscribe to logs channel:', err)
    }

    // Listen for new log entry events
    const handleNewLog = (data: any) => {
      setNewData(prev => {
        const updated = [data, ...prev]
        return updated.slice(0, 100)
      })
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    // Listen for bulk updates
    const handleBulkUpdate = (data: any) => {
      if (data.logs && Array.isArray(data.logs)) {
        setNewData(prev => {
          const updated = [...data.logs, ...prev]
          return updated.slice(0, 100)
        })
      }
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    context.client.on('logs:new-entry', handleNewLog)
    context.client.on('logs:bulk-update', handleBulkUpdate)

    return () => {
      try {
        context.client?.client?.emit('unsubscribe:channel', { channel: room })
      } catch (err) {
        console.warn('Failed to unsubscribe from logs channel:', err)
      }
    }
  }, [projectId, context?.client])

  // Sync connection status from context
  useEffect(() => {
    setIsConnected(context.isConnected)
  }, [context.isConnected])

  return { newData, isConnected, lastUpdate }
}

/**
 * Hook to subscribe to webhook delivery updates
 * Returns delivery completion/failure events
 */
export function useWebhookStream(projectId: string | null): RealtimeStreamData {
  const context = useRealtimeContext()
  const [newData, setNewData] = useState<any[]>([])
  const [isConnected, setIsConnected] = useState(context.isConnected)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  useEffect(() => {
    if (!projectId || !context?.client) {
      return
    }

    const room = `webhooks:project-${projectId}`

    // Subscribe to the channel via Socket.io directly (join room)
    try {
      context.client.client?.emit('subscribe:channel', { channel: room }, (response: { success: boolean }) => {
        if (response.success) {
          console.log(`[Realtime] Subscribed to ${room}`)
        } else {
          console.warn(`[Realtime] Failed to subscribe to ${room}`)
        }
      })
    } catch (err) {
      console.warn('Failed to subscribe to webhooks channel:', err)
    }

    // Listen for webhook delivery events
    const handleDeliveryComplete = (data: any) => {
      setNewData(prev => {
        const updated = [data, ...prev]
        return updated.slice(0, 50)
      })
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    const handleDeliveryFailed = (data: any) => {
      setNewData(prev => {
        const updated = [data, ...prev]
        return updated.slice(0, 50)
      })
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    const handleBatchUpdate = (data: any) => {
      if (data.deliveries && Array.isArray(data.deliveries)) {
        setNewData(prev => {
          const updated = [...data.deliveries, ...prev]
          return updated.slice(0, 50)
        })
      }
      setLastUpdate(new Date())
      setIsConnected(true)
    }

    context.client.on('webhooks:delivery-complete', handleDeliveryComplete)
    context.client.on('webhooks:delivery-failed', handleDeliveryFailed)
    context.client.on('webhooks:batch-update', handleBatchUpdate)

    return () => {
      try {
        context.client?.client?.emit('unsubscribe:channel', { channel: room })
      } catch (err) {
        console.warn('Failed to unsubscribe from webhooks channel:', err)
      }
    }
  }, [projectId, context?.client])

  // Sync connection status from context
  useEffect(() => {
    setIsConnected(context.isConnected)
  }, [context.isConnected])

  return { newData, isConnected, lastUpdate }
}
