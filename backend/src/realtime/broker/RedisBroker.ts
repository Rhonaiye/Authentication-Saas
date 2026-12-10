/**
 * Redis Broker
 * 
 * Production-grade broker using Redis Pub/Sub for multi-node scaling.
 * Each WS node subscribes to Redis and re-broadcasts to local sockets.
 * Enables horizontal scaling across multiple server instances.
 * 
 * Requires: REDIS_URL env var (e.g., redis://localhost:6379)
 */

import { IBroker } from './IBroker'

let Redis: any
let ioGetter: (() => any) | null = null

export class RedisBroker implements IBroker {
    private pub: any = null
    private sub: any = null
    private localHandlers = new Map<string, Set<(event: string, data: any) => void>>()
    private healthy = false

    constructor(private redisUrl: string) { }

    setIOGetter(getter: () => any): void {
        ioGetter = getter
    }

    async initialize(): Promise<void> {
        try {
            // Dynamic import so the module doesn't fail if ioredis isn't installed
            Redis = (await import('ioredis')).default

            this.pub = new Redis(this.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 3 })
            this.sub = new Redis(this.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 3 })

            await this.pub.connect()
            await this.sub.connect()

            // Handle incoming messages from Redis
            this.sub.on('message', (redisChannel: string, rawMessage: string) => {
                try {
                    const { event, data } = JSON.parse(rawMessage)

                    // Re-broadcast to local Socket.IO sockets in this node
                    const io = ioGetter?.()
                    if (io) {
                        io.to(redisChannel).emit(event, data)
                    }

                    // Fire local handlers
                    const handlers = this.localHandlers.get(redisChannel)
                    if (handlers) {
                        handlers.forEach(handler => handler(event, data))
                    }
                } catch (err) {
                    console.error('[RedisBroker] Failed to parse message:', err)
                }
            })

            this.healthy = true
            console.log('[RedisBroker] Connected to Redis at', this.redisUrl)
        } catch (err) {
            console.error('[RedisBroker] Failed to connect to Redis:', err)
            this.healthy = false
            throw err
        }
    }

    async publish(channel: string, event: string, data: any): Promise<void> {
        if (!this.pub) return
        const payload = JSON.stringify({ event, data })
        await this.pub.publish(channel, payload)
    }

    async subscribe(channel: string, handler: (event: string, data: any) => void): Promise<void> {
        if (!this.localHandlers.has(channel)) {
            this.localHandlers.set(channel, new Set())
            // Only subscribe to Redis once per channel per node
            if (this.sub) {
                await this.sub.subscribe(channel)
            }
        }
        this.localHandlers.get(channel)!.add(handler)
    }

    async unsubscribe(channel: string): Promise<void> {
        this.localHandlers.delete(channel)
        if (this.sub) {
            await this.sub.unsubscribe(channel)
        }
    }

    async publishToRoom(room: string, event: string, data: any): Promise<void> {
        // For targeted room delivery, publish through Redis
        await this.publish(room, event, data)
    }

    isHealthy(): boolean {
        return this.healthy
    }

    async shutdown(): Promise<void> {
        this.localHandlers.clear()
        if (this.pub) await this.pub.quit().catch(() => { })
        if (this.sub) await this.sub.quit().catch(() => { })
        this.healthy = false
        console.log('[RedisBroker] Shut down')
    }
}
