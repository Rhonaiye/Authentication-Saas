import mongoose, { Schema, Document } from 'mongoose'

export interface IPlatformAuditLog extends Document {
    actor: mongoose.Types.ObjectId | string
    action: string
    resource: string
    resourceId?: mongoose.Types.ObjectId | string
    details?: Record<string, any>
    ip?: string
    timestamp: Date
}

const platformAuditLogSchema = new Schema({
    actor: { type: Schema.Types.Mixed, required: true },
    action: {
        type: String,
        required: true,
        enum: [
            'register',
            'login',
            'logout',
            'password_reset_request',
            'password_reset_confirm',
            'email_verified',
            'create_project',
            'update_project',
            'delete_project',
            'invite_member',
            'remove_member',
            'update_member_role',
            'create_api_key',
            'revoke_api_key',
            'update_profile',
            'project_user_signup',
            'project_user_login',
            'project_user_password_reset',
            'rotate_project_jwt_secret',
            'rotate_project_api_key'
        ]
    },
    resource: { type: String, required: true },
    resourceId: { type: Schema.Types.Mixed, default: null },
    details: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, default: null },
    timestamp: { type: Date, default: () => new Date() }
})

platformAuditLogSchema.index({ actor: 1 })
platformAuditLogSchema.index({ action: 1 })
platformAuditLogSchema.index({ resource: 1, resourceId: 1 })
platformAuditLogSchema.index({ timestamp: -1 })

const PlatformAuditLog = mongoose.model<IPlatformAuditLog>(
    'PlatformAuditLog',
    platformAuditLogSchema
)

export default PlatformAuditLog
