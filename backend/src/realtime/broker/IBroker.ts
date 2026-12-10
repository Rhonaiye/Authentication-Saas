/**
 * Abstract Broker Interface
 * 
 * All event distribution must go through a broker.
 * Never let WebSocket layer talk directly to broadcast logic.
 * This abstraction enables swapping between Memory, Redis, NATS, or Kafka.
 */

export interface IBroker {
    /** Publish an event to a channel */
    publish(channel: string, event: string, data: any): Promise<void>

    /** Subscribe to a channel with a handler */
    subscribe(channel: string, handler: (event: string, data: any) => void): Promise<void>

    /** Unsubscribe from a channel */
    unsubscribe(channel: string): Promise<void>

    /** Publish an event targeted at a specific socket/user room */
    publishToRoom(room: string, event: string, data: any): Promise<void>

    /** Check if broker is connected and healthy */
    isHealthy(): boolean

    /** Graceful shutdown */
    shutdown(): Promise<void>
}
