import { AuditLog } from '../platform/models/auditLog'

interface LogOptions {
    projectId?: string
    userId?: string | any
    action: string
    entity: string
    entityId?: string
    status?: 'success' | 'failed'
    metadata?: any
    req?: any // Optionally pass request to extract IP/UA
}

export const logAction = async (options: LogOptions) => {
    try {
        const { req, ...rest } = options

        const logData: any = {
            ...rest,
            ip: req?.ip || req?.headers?.['x-forwarded-for'] || 'unknown',
            userAgent: req?.headers?.['user-agent'] || 'unknown'
        }

        await AuditLog.create(logData)

        // Optional: console log in dev
        if (process.env.NODE_ENV !== 'production') {
            console.log(`[AUDIT] ${options.action} on ${options.entity} - ${options.status || 'success'}`)
        }
    } catch (error) {
        console.error('Audit Log Error:', error)
    }
}
