/**
 * Channel Subscription Manager
 * 
 * Handles channel subscriptions, validation, and tracking.
 * Broadcasts go through the Broker, never directly to Socket.IO.
 * Channels are internally namespaced as {projectId}:{channel}.
 */

import { Socket } from 'socket.io'
import { getBroker } from './broker/BrokerFactory'

interface Subscription {
  socketId: string
  userId: string
  channel: string
  subscribedAt: Date
  unsubscribedAt?: Date
}

// In-memory subscription tracking (can be migrated to Redis for Phase 2)
const channelSubscriptions = new Map<string, Set<string>>() // channel -> socketIds
const subscriptionLog: Subscription[] = []

/**
 * Subscribe a socket to a channel.
 * Internally namespaces the channel as {projectId}:{channel}.
 */
export function subscribeToChannel(socket: Socket, channel: string): boolean {
  try {
    const userId = socket.data.userId as string
    const projectId = socket.data.projectId as string

    // Validate channel format
    if (!isValidChannel(channel, projectId)) {
      throw new Error('Invalid channel format or unauthorized')
    }

    // Build namespaced channel key for internal use
    const namespacedChannel = `${projectId}:${channel}`

    // Join socket to room (Socket.IO room = namespaced channel)
    socket.join(namespacedChannel)

    // Track subscription
    if (!channelSubscriptions.has(namespacedChannel)) {
      channelSubscriptions.set(namespacedChannel, new Set())
    }
    channelSubscriptions.get(namespacedChannel)!.add(socket.id)

    // Log subscription
    subscriptionLog.push({
      socketId: socket.id,
      userId,
      channel: namespacedChannel,
      subscribedAt: new Date(),
    })

    console.log(`User ${userId} subscribed to ${namespacedChannel}`)
    return true
  } catch (error) {
    console.error('Subscription error:', error)
    return false
  }
}

/**
 * Unsubscribe a socket from a channel.
 */
export function unsubscribeFromChannel(socket: Socket, channel: string): boolean {
  try {
    const userId = socket.data.userId as string
    const projectId = socket.data.projectId as string
    const namespacedChannel = `${projectId}:${channel}`

    // Leave room
    socket.leave(namespacedChannel)

    // Update tracking
    const sockets = channelSubscriptions.get(namespacedChannel)
    if (sockets) {
      sockets.delete(socket.id)
      if (sockets.size === 0) {
        channelSubscriptions.delete(namespacedChannel)
      }
    }

    // Update log
    const subscription = subscriptionLog.find(
      sub => sub.socketId === socket.id && sub.channel === namespacedChannel && !sub.unsubscribedAt
    )
    if (subscription) {
      subscription.unsubscribedAt = new Date()
    }

    console.log(`User ${userId} unsubscribed from ${namespacedChannel}`)
    return true
  } catch (error) {
    console.error('Unsubscribe error:', error)
    return false
  }
}

/**
 * Broadcast to a channel through the broker.
 * Accepts either a raw channel name or a namespaced one.
 */
export function broadcastToChannel(channel: string, event: string, data: any): void {
  const broker = getBroker()
  broker.publish(channel, event, data)
}

/**
 * Get list of subscribers for a channel.
 */
export function getChannelSubscribers(channel: string): number {
  return channelSubscriptions.get(channel)?.size || 0
}

export function getSocketSubscriptions(socketId: string): string[] {
  const subscriptions: string[] = []
  for (const [channel, socketIds] of channelSubscriptions.entries()) {
    if (socketIds.has(socketId)) {
      subscriptions.push(channel)
    }
  }
  return subscriptions
}

export function getAllChannelSubscriptions(): Map<string, Set<string>> {
  return new Map(channelSubscriptions)
}

export function getSubscriptionLogsForUser(userId: string, limit: number = 100): Subscription[] {
  return subscriptionLog.filter(sub => sub.userId === userId).slice(-limit)
}

export function getSubscriptionLogsForChannel(channel: string, limit: number = 100): Subscription[] {
  return subscriptionLog.filter(sub => sub.channel === channel).slice(-limit)
}

/**
 * Validate channel format and access.
 * 
 * Supported channel types:
 * - public:{name}       – Open to anyone in the project
 * - private:{name}      – Requires authorization
 * - presence:{name}     – Tracks who is online
 * - broadcast:{name}    – Server-to-client only
 * - user:{userId}       – Targeted at a specific user
 * - chat:room-{id}      – Legacy chat rooms
 * - dashboard:*         – Dashboard metrics
 * - notifications:*     – User notifications
 * - resource:*          – Resource updates
 * - metrics:*           – Project metrics
 * - logs:*              – Project logs
 * - webhooks:*          – Webhook delivery updates
 */
function isValidChannel(channel: string, userProjectId: string): boolean {
  const parts = channel.split(':')

  if (parts.length < 2) {
    return false
  }

  const [namespace] = parts

  // Check namespace
  const validNamespaces = [
    'chat', 'collab', 'dashboard', 'notifications', 'resource',
    'metrics', 'logs', 'webhooks',
    'public', 'private', 'presence', 'broadcast', 'user'
  ]

  if (!validNamespaces.includes(namespace)) {
    return false
  }

  // For project-scoped channels, verify user has access to the project
  const projectScopedNamespaces = ['chat', 'dashboard', 'collab', 'metrics', 'logs', 'webhooks']
  if (projectScopedNamespaces.includes(namespace)) {
    const projectPart = parts.find(p => p.startsWith('project-'))
    if (projectPart) {
      const projectId = projectPart.replace('project-', '')
      if (projectId !== userProjectId) {
        return false
      }
    }
  }

  // Resource channels must include projectId
  if (namespace === 'resource') {
    const lastPart = parts[parts.length - 1]
    if (!lastPart.includes(userProjectId) && !lastPart.includes('updates')) {
      return false
    }
  }

  return true
}

/**
 * Cleanup subscriptions on socket disconnect.
 */
export function cleanupSocketSubscriptions(socketId: string): void {
  for (const [channel, socketIds] of channelSubscriptions.entries()) {
    if (socketIds.has(socketId)) {
      socketIds.delete(socketId)
      if (socketIds.size === 0) {
        channelSubscriptions.delete(channel)
      }
    }
  }
}

/**
 * Get subscription statistics.
 */
export function getSubscriptionStats() {
  return {
    totalChannels: channelSubscriptions.size,
    totalSubscriptions: Array.from(channelSubscriptions.values()).reduce((sum, set) => sum + set.size, 0),
    totalLogsRecorded: subscriptionLog.length,
  }
}
