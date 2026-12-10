import mongoose, { Schema, Document } from 'mongoose'

export interface IAuditLog extends Document {
    projectId?: mongoose.Types.ObjectId
    userId?: mongoose.Types.ObjectId | string // Can be platform user or project user
    action: string
    entity: string
    entityId?: string
    status: 'success' | 'failed'
    metadata: any
    ip?: string
    userAgent?: string
    createdAt: Date
}

const auditLogSchema = new Schema<IAuditLog>(
    {
        projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
        userId: { type: Schema.Types.Mixed, index: true },
        action: { type: String, required: true },
        entity: { type: String, required: true },
        entityId: { type: String },
        status: { type: String, enum: ['success', 'failed'], default: 'success' },
        metadata: { type: Schema.Types.Mixed, default: {} },
        ip: { type: String },
        userAgent: { type: String },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
)

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema)
