/**
 * Realtime Entry Point
 * 
 * Initializes the broker and sets up the realtime engine.
 * Presence is handled by PresenceService, not here.
 * All events flow through: EventProcessor → Broker → WebSocket Nodes.
 */

import { Server as SocketIOServer } from 'socket.io'
import { initializeBroker } from './broker/BrokerFactory'

export async function setupRealtimeEngine(io: SocketIOServer): Promise<void> {
  // Initialize broker with Socket.IO reference
  await initializeBroker(() => io)

  console.log('[RealtimeEngine] Engine initialized')
  console.log('[RealtimeEngine] Architecture:')
  console.log('  → Broker:    ✅ Abstracted (memory/redis)')
  console.log('  → Quota:     ✅ Centralized')
  console.log('  → Processor: ✅ Stateless')
  console.log('  → Presence:  ✅ Separate service')
  console.log('  → Channels:  ✅ Namespaced ({projectId}:{channel})')
}

/**
 * Legacy backward-compatible setup function.
 * Wraps setupRealtimeEngine for sync callers.
 */
export function setupRealtimeHandlers(io: SocketIOServer): void {
  setupRealtimeEngine(io).catch(err => {
    console.error('[RealtimeEngine] Failed to initialize:', err)
  })
}
