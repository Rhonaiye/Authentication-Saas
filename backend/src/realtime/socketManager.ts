/**
 * Socket Manager
 * 
 * ONLY manages WebSocket connections.
 * Does NOT handle billing, quota, or business logic.
 * All event distribution goes through the Broker.
 */

import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer, Socket } from 'socket.io'
import { validateSocketConnection, ensureSocketAuthenticated } from './socketAuth'
import { subscribeToChannel, unsubscribeFromChannel, cleanupSocketSubscriptions } from './subscriptions'
import { setupMessageHandlers } from './handlers/messageHandler'
import { recordConnectionStart, recordConnectionEnd } from './usageTracker'
import { getBroker } from './broker/BrokerFactory'
import { getPresenceService } from './presence/PresenceService'
import { getQuotaService } from './quota/QuotaService'

let io: SocketIOServer | null = null

// Store active socket connections by project
const activeConnections = new Map<string, Set<Socket>>()

export function initializeSocketIO(httpServer: HTTPServer): SocketIOServer {
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3001'

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: 1e6, // 1MB
  })

  // Connection handler
  io.on('connection', async (socket: Socket) => {
    // Validate auth on connection
    if (!validateSocketConnection(socket)) {
      socket.disconnect()
      console.log(`⛔ Socket rejected: ${socket.id} - Auth failed`)
      return
    }

    const projectId = socket.data.projectId as string
    const userId = socket.data.userId as string

    // Check connection limit
    const quotaService = getQuotaService()
    const quotaCheck = await quotaService.canConnect(projectId)

    if (!quotaCheck.allowed) {
      socket.emit('error:connection_limit', {
        message: 'Maximum concurrent connections reached for this project',
        reason: quotaCheck.reason,
        current: quotaCheck.current,
        limit: quotaCheck.limit,
      })
      socket.disconnect()
      console.log(`⛔ Socket rejected: ${socket.id} - Connection limit exceeded (${quotaCheck.current}/${quotaCheck.limit})`)
      return
    }

    // Track connection
    if (!activeConnections.has(projectId)) {
      activeConnections.set(projectId, new Set())
    }
    activeConnections.get(projectId)!.add(socket)

    // Record usage
    recordConnectionStart(projectId)

    // Register presence (delegated to PresenceService)
    const presence = getPresenceService()
    presence.join(projectId, userId)

    // Send quota status to client
    const limitStatus = await quotaService.getLimitStatus(projectId)
    socket.emit('quota:status', limitStatus)

    console.log(`✅ Socket connected | ID: ${socket.id.substring(0, 8)}... | User: ${userId} | Project: ${projectId} | Connections: ${quotaCheck.current + 1}/${quotaCheck.limit}`)

    // Subscribe to channel
    socket.on('subscribe:channel', (payload: { channel: string }, callback) => {
      const success = subscribeToChannel(socket, payload.channel)
      callback({ success })
      if (success) {
        socket.emit('subscribed', { channel: payload.channel })
        // Track presence on channel level
        presence.joinChannel(`${projectId}:${payload.channel}`, userId)
      }
    })

    // Unsubscribe from channel
    socket.on('unsubscribe:channel', (payload: { channel: string }, callback?: any) => {
      const success = unsubscribeFromChannel(socket, payload.channel)
      if (callback && typeof callback === 'function') {
        callback({ success })
      }
      if (success) {
        socket.emit('unsubscribed', { channel: payload.channel })
        presence.leaveChannel(`${projectId}:${payload.channel}`, userId)
      }
    })

    // Setup message handlers
    setupMessageHandlers(socket)

    // Disconnection handler
    socket.on('disconnect', () => {
      const connections = activeConnections.get(projectId)
      if (connections) {
        connections.delete(socket)
        if (connections.size === 0) {
          activeConnections.delete(projectId)
        }
      }

      recordConnectionEnd(projectId)
      cleanupSocketSubscriptions(socket.id)
      presence.leave(projectId, userId)

      console.log(`❌ Socket disconnected | ID: ${socket.id.substring(0, 8)}... | Project: ${projectId}`)
    })

    // Error handler
    socket.on('error', (error) => {
      console.error(`⚠️  Socket error | ID: ${socket.id.substring(0, 8)}...:`, error)
    })
  })

  return io
}

export function getSocketIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initializeSocketIO first.')
  }
  return io
}

export function getActiveConnections(projectId?: string): number {
  if (!projectId) {
    let total = 0
    activeConnections.forEach(connections => {
      total += connections.size
    })
    return total
  }
  return activeConnections.get(projectId)?.size || 0
}

export function getProjectConnections(projectId: string): Socket[] {
  return Array.from(activeConnections.get(projectId) || [])
}

// Broadcast via broker (project-level)
export function broadcastToProject(projectId: string, event: string, data: any): void {
  const broker = getBroker()
  broker.publishToRoom(`project:${projectId}`, event, data)
}

// Broadcast via broker (room-level)
export function broadcastToRoom(room: string, event: string, data: any): void {
  const broker = getBroker()
  broker.publishToRoom(room, event, data)
}

// Send to specific user via broker
export function sendToUser(userId: string, event: string, data: any): void {
  const broker = getBroker()
  broker.publishToRoom(`user:${userId}`, event, data)
}

// Send to specific socket (direct, no broker needed)
export function sendToSocket(socketId: string, event: string, data: any): void {
  if (io) {
    io.to(socketId).emit(event, data)
  }
}
