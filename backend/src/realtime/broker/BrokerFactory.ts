/**
 * Broker Factory
 * 
 * Selects the appropriate broker implementation based on environment configuration.
 * Usage: `const broker = getBroker()`
 * 
 * Config: Set REALTIME_BROKER=redis and REDIS_URL=redis://localhost:6379 for production.
 * Default: memory (zero-config, single-node)
 */

import { IBroker } from './IBroker'
import { MemoryBroker } from './MemoryBroker'
import { RedisBroker } from './RedisBroker'

let brokerInstance: (MemoryBroker | RedisBroker) | null = null

/**
 * Initialize the broker. Call once at server startup.
 */
export async function initializeBroker(ioGetter: () => any): Promise<IBroker> {
    const brokerType = process.env.REALTIME_BROKER || 'memory'

    if (brokerType === 'redis') {
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'
        const redisBroker = new RedisBroker(redisUrl)
        redisBroker.setIOGetter(ioGetter)
        await redisBroker.initialize()
        brokerInstance = redisBroker
        console.log('[BrokerFactory] Using RedisBroker')
    } else {
        const memoryBroker = new MemoryBroker()
        memoryBroker.setIOGetter(ioGetter)
        brokerInstance = memoryBroker
        console.log('[BrokerFactory] Using MemoryBroker')
    }

    return brokerInstance
}

/**
 * Get the active broker instance.
 * Must be called after `initializeBroker()`.
 */
export function getBroker(): IBroker {
    if (!brokerInstance) {
        // Fallback: auto-create memory broker if not initialized
        const memoryBroker = new MemoryBroker()
        brokerInstance = memoryBroker
        console.warn('[BrokerFactory] Auto-created MemoryBroker (not initialized)')
    }
    return brokerInstance
}
