/**
 * Memory Broker
 * 
 * Default broker implementation that wraps Socket.IO's built-in room broadcasting.
 * Zero external dependencies. Works exactly like the current system.
 * Use this for single-node deployments or development.
 */

import { IBroker } from './IBroker'

let ioGetter: (() => any) | null = null

export class MemoryBroker implements IBroker {
    private handlers = new Map<string, Set<(event: string, data: any) => void>>()

    /**
     * Set the Socket.IO server reference.
     * Called once during initialization.
     */
    setIOGetter(getter: () => any): void {
        ioGetter = getter
    }

    async publish(channel: string, event: string, data: any): Promise<void> {
        // Broadcast via Socket.IO rooms
        const io = ioGetter?.()
        if (io) {
            io.to(channel).emit(event, data)
        }

        // Also fire local handlers (for internal subscribers)
        const channelHandlers = this.handlers.get(channel)
        if (channelHandlers) {
            channelHandlers.forEach(handler => handler(event, data))
        }
    }

    async subscribe(channel: string, handler: (event: string, data: any) => void): Promise<void> {
        if (!this.handlers.has(channel)) {
            this.handlers.set(channel, new Set())
        }
        this.handlers.get(channel)!.add(handler)
    }

    async unsubscribe(channel: string): Promise<void> {
        this.handlers.delete(channel)
    }

    async publishToRoom(room: string, event: string, data: any): Promise<void> {
        const io = ioGetter?.()
        if (io) {
            io.to(room).emit(event, data)
        }
    }

    isHealthy(): boolean {
        return true // Memory broker is always healthy
    }

    async shutdown(): Promise<void> {
        this.handlers.clear()
    }
}
