/**
 * Webhook Emitter
 * 
 * Emits webhook delivery events through the Broker.
 */

import { getBroker } from '../broker/BrokerFactory'

export interface WebhookDeliveryData {
  _id: string
  webhookId: string
  status: string
  http_status?: number
  response_code?: string
  timestamp: string
  attempt?: number
}

/**
 * Emit a webhook delivery completion event to all subscribed clients
 */
export function emitDeliveryComplete(projectId: string, deliveryData: WebhookDeliveryData): void {
  try {
    const room = `webhooks:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'webhooks:delivery-complete', {
      deliveryId: deliveryData._id,
      webhookId: deliveryData.webhookId,
      status: deliveryData.status,
      http_status: deliveryData.http_status,
      response_code: deliveryData.response_code,
      timestamp: deliveryData.timestamp,
      attempt: deliveryData.attempt,
    })
  } catch (error) {
    console.error(`[webhookEmitter] Failed to emit delivery complete:`, error)
  }
}

/**
 * Emit a webhook delivery failure event to all subscribed clients
 */
export function emitDeliveryFailed(projectId: string, deliveryData: WebhookDeliveryData): void {
  try {
    const room = `webhooks:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'webhooks:delivery-failed', {
      deliveryId: deliveryData._id,
      webhookId: deliveryData.webhookId,
      status: deliveryData.status,
      http_status: deliveryData.http_status,
      response_code: deliveryData.response_code,
      timestamp: deliveryData.timestamp,
      attempt: deliveryData.attempt,
    })
  } catch (error) {
    console.error(`[webhookEmitter] Failed to emit delivery failed:`, error)
  }
}

/**
 * Emit a batch webhook delivery updates
 */
export function emitBatchUpdate(projectId: string, deliveries: WebhookDeliveryData[]): void {
  try {
    const room = `webhooks:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'webhooks:batch-update', {
      deliveries: deliveries.map(d => ({
        deliveryId: d._id,
        webhookId: d.webhookId,
        status: d.status,
        http_status: d.http_status,
        response_code: d.response_code,
        timestamp: d.timestamp,
        attempt: d.attempt,
      })),
    })
  } catch (error) {
    console.error(`[webhookEmitter] Failed to emit batch update:`, error)
  }
}
