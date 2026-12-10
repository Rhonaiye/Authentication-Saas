/**
 * Audit Log Emitter
 * 
 * Emits audit log events through the Broker.
 */

import { getBroker } from '../broker/BrokerFactory'

export interface AuditLogData {
  _id: string
  action: string
  resource: string
  details: any
  actor: string
  timestamp: string
  ip?: string
}

/**
 * Emit a new audit log entry event to all subscribed clients
 */
export function emitNewLog(projectId: string, logData: AuditLogData): void {
  try {
    const room = `logs:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'logs:new-entry', {
      _id: logData._id,
      action: logData.action,
      resource: logData.resource,
      details: logData.details,
      actor: logData.actor,
      timestamp: logData.timestamp,
      ip: logData.ip,
    })
  } catch (error) {
    console.error(`[auditLogEmitter] Failed to emit new log:`, error)
  }
}

/**
 * Emit a batch of audit log updates (for bulk operations)
 */
export function emitBulkUpdate(projectId: string, logs: AuditLogData[]): void {
  try {
    const room = `logs:project-${projectId}`
    const broker = getBroker()
    broker.publishToRoom(room, 'logs:bulk-update', {
      logs: logs.map(log => ({
        _id: log._id,
        action: log.action,
        resource: log.resource,
        details: log.details,
        actor: log.actor,
        timestamp: log.timestamp,
        ip: log.ip,
      })),
    })
  } catch (error) {
    console.error(`[auditLogEmitter] Failed to emit bulk update:`, error)
  }
}
