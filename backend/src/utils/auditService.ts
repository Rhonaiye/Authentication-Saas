import { Request } from 'express'
import PlatformAuditLog from '@/platform/models/platformAuditLog'
import { emitNewLog } from '@/realtime/broadcasts/auditLogEmitter'

/**
 * Centralized audit logging service.
 * Provides helpers for both platform-level and project-level audit logging.
 */

interface AuditEntry {
    actor: string
    action: string
    resource: string
    resourceId?: string
    details?: Record<string, any>
    ip?: string
}

/**
 * Log an action to the platform audit log (stored in platform DB).
 */
export const logPlatformAction = async (entry: AuditEntry): Promise<void> => {
    try {
        const log = await PlatformAuditLog.create({
            actor: entry.actor,
            action: entry.action,
            resource: entry.resource,
            resourceId: entry.resourceId || undefined,
            details: entry.details || {},
            ip: entry.ip || undefined,
            timestamp: new Date()
        })
        // Note: Platform audit logs don't emit to project-level sockets
        // They could emit to admin/system sockets in the future
    } catch (error) {
        console.error('Failed to write platform audit log:', error)
    }
}

/**
 * Log an action to a project's audit log (stored in project DB).
 */
export const logProjectAction = async (
    auditLogModel: any,
    entry: AuditEntry,
    projectId?: string
): Promise<void> => {
    try {
        const log = await auditLogModel.create({
            actor: entry.actor,
            action: entry.action,
            resource: entry.resource,
            resourceId: entry.resourceId || undefined,
            changes: entry.details || {},
            ip: entry.ip || undefined,
            timestamp: new Date()
        })

        // Emit real-time update to connected clients if projectId is available
        if (projectId) {
            try {
                emitNewLog(projectId, {
                    _id: log._id.toString(),
                    action: log.action,
                    resource: log.resource,
                    details: log.changes || log.details || {},
                    actor: log.actor,
                    timestamp: log.timestamp.toISOString(),
                    ip: log.ip
                })
            } catch (emitError) {
                console.error('Failed to emit audit log event:', emitError)
            }
        }
    } catch (error) {
        console.error('Failed to write project audit log:', error)
    }
}

/**
 * Helper to extract audit info from a request object.
 */
export const auditFromRequest = (req: Request): { actor: string; ip: string } => {
    const user = (req as any).user
    return {
        actor: user?.userId || 'anonymous',
        ip: req.ip || 'unknown'
    }
}
