/**
 * Event Processor
 * 
 * Stateless event processing layer.
 * Normalizes, enriches, and routes all events before publishing to the broker.
 * You can spin up 100 of these without breaking anything.
 * 
 * Every event gets:
 * - Unique ID (nanoid-style)
 * - Timestamp
 * - ProjectId
 * - Standard envelope format
 */

import { getBroker } from '../broker/BrokerFactory'
import { getQuotaService } from '../quota/QuotaService'
import crypto from 'crypto'

/**
 * Standard event envelope.
 * All events flowing through the system use this format.
 */
export interface RealtimeEvent {
    id: string
    projectId: string
    channel: string
    event: string
    data: any
    sender?: { id: string; email: string }
    timestamp: number
}

/**
 * Generate a short unique event ID.
 */
function generateEventId(): string {
    return `evt_${crypto.randomBytes(6).toString('hex')}`
}

class EventProcessor {
    /**
     * Process and publish an event.
     * This is the ONLY way events should enter the broker.
     */
    async processAndPublish(params: {
        projectId: string
        channel: string
        event: string
        data: any
        sender?: { id: string; email: string }
    }): Promise<RealtimeEvent> {
        const { projectId, channel, event, data, sender } = params

        // Build namespaced channel
        const namespacedChannel = channel.includes(':') && channel.startsWith(projectId)
            ? channel
            : `${projectId}:${channel}`

        // Enrich event
        const enrichedEvent: RealtimeEvent = {
            id: generateEventId(),
            projectId,
            channel: namespacedChannel,
            event,
            data,
            sender,
            timestamp: Date.now(),
        }

        // Track usage
        if (event.startsWith('message:')) {
            const quota = getQuotaService()
            quota.recordMessage(projectId)
        }

        // Publish through broker
        const broker = getBroker()
        await broker.publish(namespacedChannel, event, enrichedEvent.data)

        return enrichedEvent
    }

    /**
     * Process a system/internal event (no sender, no quota tracking).
     */
    async processSystemEvent(params: {
        projectId: string
        channel: string
        event: string
        data: any
    }): Promise<void> {
        const { projectId, channel, event, data } = params

        const namespacedChannel = channel.includes(':') && channel.startsWith(projectId)
            ? channel
            : `${projectId}:${channel}`

        const broker = getBroker()
        await broker.publish(namespacedChannel, event, data)
    }

    /**
     * Broadcast to a raw room (e.g., project-level or user-level rooms).
     * Used for metrics, logs, webhooks emitters.
     */
    async broadcastToRoom(room: string, event: string, data: any): Promise<void> {
        const broker = getBroker()
        await broker.publishToRoom(room, event, data)
    }
}

// Singleton
let processorInstance: EventProcessor | null = null

export function getEventProcessor(): EventProcessor {
    if (!processorInstance) {
        processorInstance = new EventProcessor()
    }
    return processorInstance
}
