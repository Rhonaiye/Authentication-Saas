/**
 * Message Handler
 * 
 * Handles chat message send, edit, delete, and typing indicators.
 * All message events route through EventProcessor → Broker pipeline.
 * Does NOT broadcast directly to Socket.IO.
 */

import { Socket } from 'socket.io'
import { getSocketUser } from '../socketAuth'
import { getEventProcessor } from '../processor/EventProcessor'
import { getQuotaService } from '../quota/QuotaService'
import { getConnectionManager } from '../../core/connectionManager'
import { getChatMessageModel } from '../../project/models/realtimeModels'

export interface ChatMessagePayload {
  channel: string
  text: string
  attachments?: string[]
}

export interface ChatMessageData {
  id: string
  type: 'message'
  channel: string
  sender: {
    id: string
    email: string
  }
  content: string
  attachments?: string[]
  timestamp: string
}

export function setupMessageHandlers(socket: Socket): void {
  const processor = getEventProcessor()
  const quota = getQuotaService()

  // Handle incoming messages
  socket.on('message:send', async (payload: ChatMessagePayload, callback) => {
    try {
      const user = getSocketUser(socket)

      if (!user.userId || !user.projectId) {
        return callback({ success: false, error: 'Not authenticated' })
      }

      // Validate payload
      if (!payload.channel || !payload.text) {
        return callback({ success: false, error: 'Missing required fields' })
      }

      // Check quota BEFORE processing
      const canSend = await quota.canSendMessage(user.projectId, payload.text.length)
      if (!canSend.allowed) {
        socket.emit('error:limit_exceeded', { type: canSend.reason })
        return callback({ success: false, error: `Limit exceeded: ${canSend.reason}` })
      }

      // Get project database connection
      const connectionManager = getConnectionManager()
      const projectDb = await connectionManager.getConnection(user.projectId, { database_mode: 'managed' } as any)

      if (!projectDb) {
        return callback({ success: false, error: 'Project database not available' })
      }

      // Save to database
      const ChatMessage = getChatMessageModel(projectDb)
      const message = new ChatMessage({
        channel: payload.channel,
        sender: user.userId,
        content: payload.text,
        attachments: payload.attachments || [],
      })
      const savedMessage = await message.save()

      // Prepare message data
      const messageData: ChatMessageData = {
        id: savedMessage._id.toString(),
        type: 'message',
        channel: payload.channel,
        sender: { id: user.userId, email: user.email || '' },
        content: payload.text,
        attachments: payload.attachments || [],
        timestamp: new Date().toISOString(),
      }

      // Route through EventProcessor → Broker
      await processor.processAndPublish({
        projectId: user.projectId,
        channel: payload.channel,
        event: 'message:received',
        data: messageData,
        sender: { id: user.userId, email: user.email || '' },
      })

      callback({ success: true, messageId: savedMessage._id })
    } catch (error) {
      console.error('Error sending message:', error)
      callback({ success: false, error: 'Failed to send message' })
    }
  })

  // Handle message edit
  socket.on('message:edit', async (payload: { messageId: string; channel: string; text: string }, callback) => {
    try {
      const user = getSocketUser(socket)

      if (!user.userId || !user.projectId) {
        return callback({ success: false, error: 'Not authenticated' })
      }

      if (!payload.messageId || !payload.text) {
        return callback({ success: false, error: 'Missing required fields' })
      }

      const connectionManager = getConnectionManager()
      const projectDb = await connectionManager.getConnection(user.projectId, { database_mode: 'managed' } as any)

      if (!projectDb) {
        return callback({ success: false, error: 'Project database not available' })
      }

      const ChatMessage = getChatMessageModel(projectDb)

      const updatedMessage = await ChatMessage.findOneAndUpdate(
        { _id: payload.messageId, sender: user.userId, deleted_at: null },
        { content: payload.text, edited_at: new Date() },
        { new: true }
      )

      if (!updatedMessage) {
        return callback({ success: false, error: 'Message not found or unauthorized' })
      }

      // Route through EventProcessor → Broker
      await processor.processAndPublish({
        projectId: user.projectId,
        channel: payload.channel,
        event: 'message:updated',
        data: {
          id: updatedMessage._id,
          content: updatedMessage.content,
          edited_at: updatedMessage.edited_at,
          timestamp: new Date().toISOString(),
        },
        sender: { id: user.userId, email: user.email || '' },
      })

      callback({ success: true })
    } catch (error) {
      console.error('Error editing message:', error)
      callback({ success: false, error: 'Failed to edit message' })
    }
  })

  // Handle message delete
  socket.on('message:delete', async (payload: { messageId: string; channel: string }, callback) => {
    try {
      const user = getSocketUser(socket)

      if (!user.userId || !user.projectId) {
        return callback({ success: false, error: 'Not authenticated' })
      }

      const connectionManager = getConnectionManager()
      const projectDb = await connectionManager.getConnection(user.projectId, { database_mode: 'managed' } as any)

      if (!projectDb) {
        return callback({ success: false, error: 'Project database not available' })
      }

      const ChatMessage = getChatMessageModel(projectDb)

      const deletedMessage = await ChatMessage.findOneAndUpdate(
        { _id: payload.messageId, sender: user.userId, deleted_at: null },
        { deleted_at: new Date() },
        { new: true }
      )

      if (!deletedMessage) {
        return callback({ success: false, error: 'Message not found or unauthorized' })
      }

      // Route through EventProcessor → Broker
      await processor.processAndPublish({
        projectId: user.projectId,
        channel: payload.channel,
        event: 'message:deleted',
        data: { id: deletedMessage._id, timestamp: new Date().toISOString() },
        sender: { id: user.userId, email: user.email || '' },
      })

      callback({ success: true })
    } catch (error) {
      console.error('Error deleting message:', error)
      callback({ success: false, error: 'Failed to delete message' })
    }
  })

  // Typing indicators (ephemeral, routed through processor)
  socket.on('typing:start', (payload: { channel: string }) => {
    const user = getSocketUser(socket)
    if (!user.userId || !user.projectId) return

    processor.processAndPublish({
      projectId: user.projectId,
      channel: payload.channel,
      event: 'typing:started',
      data: { userId: user.userId, email: user.email, timestamp: new Date().toISOString() },
    }).catch(() => { })
  })

  socket.on('typing:stop', (payload: { channel: string }) => {
    const user = getSocketUser(socket)
    if (!user.userId || !user.projectId) return

    processor.processAndPublish({
      projectId: user.projectId,
      channel: payload.channel,
      event: 'typing:stopped',
      data: { userId: user.userId, timestamp: new Date().toISOString() },
    }).catch(() => { })
  })
}
