/**
 * Analytics Emitter
 * 
 * Emits analytics events through the Broker, not directly to Socket.IO.
 */

import { getBroker } from '../broker/BrokerFactory'

export interface AnalyticsRequestData {
  _id: string
  method: string
  path: string
  status_code: number
  response_time_ms: number
  timestamp: string
  ip?: string
}

export interface AnalyticsMetricsData {
  api_calls_recent: number
  failed_calls_recent: number
  avg_response_time_ms: number
  timestamp: string
}

/**
 * Emit a new API request event to all subscribed clients
 */
export function emitNewRequest(projectId: string, requestData: AnalyticsRequestData): void {
  try {
    const room = `metrics:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'analytics:new-request', {
      logId: requestData._id,
      method: requestData.method,
      path: requestData.path,
      status_code: requestData.status_code,
      response_time_ms: requestData.response_time_ms,
      timestamp: requestData.timestamp,
      ip: requestData.ip,
    })
  } catch (error) {
    console.error(`[analyticsEmitter] Failed to emit new request:`, error)
  }
}

/**
 * Emit aggregated metrics update event to all subscribed clients
 */
export function emitMetricsUpdate(projectId: string, metricsData: AnalyticsMetricsData): void {
  try {
    const room = `metrics:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'analytics:metrics-update', {
      api_calls_recent: metricsData.api_calls_recent,
      failed_calls_recent: metricsData.failed_calls_recent,
      avg_response_time_ms: metricsData.avg_response_time_ms,
      timestamp: metricsData.timestamp,
    })
  } catch (error) {
    console.error(`[analyticsEmitter] Failed to emit metrics update:`, error)
  }
}
