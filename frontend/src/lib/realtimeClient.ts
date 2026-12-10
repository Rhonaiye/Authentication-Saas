import io, { Socket } from 'socket.io-client'

export interface RealtimeClientConfig {
  url: string
  token: string
  projectId: string
  reconnection?: boolean
  reconnectionDelay?: number
  reconnectionDelayMax?: number
  reconnectionAttempts?: number
}

export interface ChatMessage {
  id: string
  channel: string
  sender: {
    id: string
    email: string
  }
  content: string
  attachments?: string[]
  timestamp: string
}

export type RealtimeEventCallback<T = any> = (data: T) => void

export class CloudSpakRealtime {
  private socket: Socket | null = null
  private config: RealtimeClientConfig
  private eventListeners: Map<string, Set<RealtimeEventCallback>> = new Map()
  private messageQueue: Array<{ channel: string; text: string; attachments?: string[] }> = []
  private isOnline: boolean = true

  constructor(config: RealtimeClientConfig) {
    this.config = {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      ...config,
    }
  }

  /**
   * Connect to the realtime server
   */
  public connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(this.config.url, {
          auth: {
            token: this.config.token,
            projectId: this.config.projectId,
          },
          reconnection: this.config.reconnection,
          reconnectionDelay: this.config.reconnectionDelay,
          reconnectionDelayMax: this.config.reconnectionDelayMax,
          reconnectionAttempts: this.config.reconnectionAttempts,
          transports: ['websocket', 'polling'],
        })

        // Connection events
        this.socket.on('connect', () => {
          console.log(`Connected to realtime server: ${this.socket!.id}`)
          this.isOnline = true
          this.flushMessageQueue()
          this.emit('connected')
          resolve()
        })

        this.socket.on('disconnect', () => {
          this.isOnline = false
          this.emit('disconnected')
        })

        this.socket.on('connect_error', (error) => {
          console.error('Connection error:', error)
          this.emit('error', { type: 'connection', error })
          reject(error)
        })

        // Global error handler
        this.socket.on('error', (error) => {
          console.error('Socket error:', error)
          this.emit('error', { type: 'socket', error })
        })

        // Limit exceeded events
        this.socket.on('error:limit_exceeded', (limitInfo) => {
          this.emit('limit_exceeded', limitInfo)
        })

        // Connection limit exceeded
        this.socket.on('error:connection_limit', (limitInfo) => {
          console.error('Connection limit exceeded:', limitInfo)
          this.emit('error', { type: 'connection_limit', ...limitInfo })
          reject(new Error(`Connection limit exceeded: ${limitInfo.current}/${limitInfo.limit}`))
        })

        // Quota status update
        this.socket.on('quota:status', (status) => {
          this.emit('quota:status', status)
        })
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * Disconnect from the realtime server
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  /**
   * Subscribe to a channel
   */
  public subscribe(channel: string, callback: RealtimeEventCallback<ChatMessage>): void {
    if (!this.socket) {
      throw new Error('Not connected. Call connect() first.')
    }

    // Subscribe to channel
    this.socket.emit('subscribe:channel', { channel }, (response: { success: boolean }) => {
      if (response.success) {
        // Listen for messages on this channel
        this.on(`message:${channel}`, callback)
      }
    })

    // Setup message listener
    this.socket.on('message:received', (data: ChatMessage) => {
      if (data.channel === channel) {
        callback(data)
      }
    })
  }

  /**
   * Unsubscribe from a channel
   */
  public unsubscribe(channel: string): void {
    if (!this.socket) return

    this.socket.emit('unsubscribe:channel', { channel }, (response: { success: boolean }) => {
      if (response.success) {
        // Remove listeners
        this.off(`message:${channel}`)
      }
    })
  }

  /**
   * Send a message to a channel
   */
  public send(channel: string, text: string, attachments?: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Not connected'))
        return
      }

      if (!this.isOnline) {
        // Queue message for later delivery
        this.messageQueue.push({ channel, text, attachments })
        resolve('queued')
        return
      }

      this.socket.emit(
        'message:send',
        { channel, text, attachments },
        (ack: { success: boolean; messageId?: string; error?: string }) => {
          if (ack.success) {
            resolve(ack.messageId || '')
          } else {
            reject(new Error(ack.error || 'Failed to send message'))
          }
        }
      )
    })
  }

  /**
   * Edit a message
   */
  public editMessage(messageId: string, channel: string, newText: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Not connected'))
        return
      }

      this.socket.emit(
        'message:edit',
        { messageId, channel, text: newText },
        (ack: { success: boolean; error?: string }) => {
          if (ack.success) {
            resolve()
          } else {
            reject(new Error(ack.error || 'Failed to edit message'))
          }
        }
      )
    })
  }

  /**
   * Delete a message
   */
  public deleteMessage(messageId: string, channel: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Not connected'))
        return
      }

      this.socket.emit(
        'message:delete',
        { messageId, channel },
        (ack: { success: boolean; error?: string }) => {
          if (ack.success) {
            resolve()
          } else {
            reject(new Error(ack.error || 'Failed to delete message'))
          }
        }
      )
    })
  }

  /**
   * Send typing indicator
   */
  public startTyping(channel: string): void {
    if (this.socket) {
      this.socket.emit('typing:start', { channel })
    }
  }

  /**
   * Stop typing indicator
   */
  public stopTyping(channel: string): void {
    if (this.socket) {
      this.socket.emit('typing:stop', { channel })
    }
  }

  /**
   * Listen to custom event
   */
  public on<T = any>(event: string, callback: RealtimeEventCallback<T>): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set())
    }
    this.eventListeners.get(event)!.add(callback)

    // Also attach to socket if connected
    if (this.socket && !['connected', 'disconnected', 'error', 'limit_exceeded'].includes(event)) {
      this.socket.on(event, callback)
    }
  }

  /**
   * Stop listening to event
   */
  public off(event: string, callback?: RealtimeEventCallback): void {
    if (callback) {
      this.eventListeners.get(event)?.delete(callback)
    } else {
      this.eventListeners.delete(event)
    }

    if (this.socket) {
      this.socket.off(event, callback)
    }
  }

  /**
   * Emit event
   */
  private emit<T = any>(event: string, data?: T): void {
    const callbacks = this.eventListeners.get(event)
    if (callbacks) {
      callbacks.forEach(callback => callback(data))
    }
  }

  /**
   * Flush queued messages
   */
  private async flushMessageQueue(): Promise<void> {
    const queue = [...this.messageQueue]
    this.messageQueue = []

    for (const msg of queue) {
      try {
        await this.send(msg.channel, msg.text, msg.attachments)
      } catch (error) {
        console.error('Error sending queued message:', error)
        // Re-queue on failure
        this.messageQueue.push(msg)
      }
    }
  }

  /**
   * Check if connected
   */
  public isConnected(): boolean {
    return !!this.socket?.connected
  }

  /**
   * Get socket ID
   */
  public getSocketId(): string | null {
    return this.socket?.id || null
  }

  /**
   * Get underlying socket instance (for direct Socket.io operations)
   */
  public get client(): Socket | null {
    return this.socket
  }
}

export default CloudSpakRealtime
