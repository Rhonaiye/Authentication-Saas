import mongoose, { Schema } from 'mongoose'

// ProjectUser - Users within a project (project-specific accounts with authentication)
export const createProjectUserModel = (connection: mongoose.Connection) => {
  if (connection.models.ProjectUser) return connection.models.ProjectUser
  const projectUserSchema = new Schema(
    {
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
      },
      name: { type: String, required: true },
      phone: { type: String, default: null, trim: true },
      password_hash: { type: String, required: false },
      role: {
        type: String,
        enum: ['admin', 'editor', 'viewer', 'member'],
        default: 'member'
      },
      permissions: { type: Schema.Types.Mixed, default: [] },
      is_active: { type: Boolean, default: true },
      is_verified: { type: Boolean, default: false },
      metadata: { type: Schema.Types.Mixed, default: {} },
      last_login: { type: Date, default: null },
      password_reset_token: { type: String, default: null },
      password_reset_expires_at: { type: Date, default: null },
      // Account lockout
      failed_login_attempts: { type: Number, default: 0 },
      locked_until: { type: Date, default: null },
      // 2FA
      two_factor_enabled: { type: Boolean, default: false },
      two_factor_secret: { type: String, default: null },
      two_factor_backup_codes: { type: [String], default: [] },
      // Magic link auth
      magic_link_enabled: { type: Boolean, default: false },
      // OAuth linked accounts
      oauth_providers: {
        type: [{
          provider: { type: String },
          provider_user_id: { type: String },
          linked_at: { type: Date, default: () => new Date() }
        }],
        default: []
      }
    },
    { timestamps: true, strict: false }
  )


  return connection.model('ProjectUser', projectUserSchema)
}

// ProjectMember - Links platform users to projects with RBAC
export const createProjectMemberModel = (connection: mongoose.Connection) => {
  if (connection.models.ProjectMember) return connection.models.ProjectMember
  const projectMemberSchema = new Schema(
    {
      platform_user_id: { type: Schema.Types.ObjectId, required: true },
      role: {
        type: String,
        enum: ['admin', 'member', 'viewer', 'guest'],
        default: 'member'
      },
      custom_permissions: { type: Schema.Types.Mixed, default: [] },
      invited_by: { type: Schema.Types.ObjectId, default: null },
      invite_date: { type: Date, default: () => new Date() },
      status: {
        type: String,
        enum: ['pending', 'accepted'],
        default: 'accepted'
      },
      is_active: { type: Boolean, default: true }
    },
    { timestamps: true }
  )

  return connection.model('ProjectMember', projectMemberSchema)
}

// ProjectRole - Custom roles per project
export const createProjectRoleModel = (connection: mongoose.Connection) => {
  if (connection.models.ProjectRole) return connection.models.ProjectRole
  const projectRoleSchema = new Schema(
    {
      name: { type: String, required: true, unique: true },
      description: { type: String, default: null },
      permissions: [{ type: String }]
    },
    { timestamps: true }
  )

  return connection.model('ProjectRole', projectRoleSchema)
}

// AuditLog - Audit trail
export const createAuditLogModel = (connection: mongoose.Connection) => {
  if (connection.models.AuditLog) return connection.models.AuditLog
  const auditLogSchema = new Schema({
    actor: { type: String, required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: { type: Schema.Types.ObjectId, default: null },
    changes: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, default: null },
    timestamp: { type: Date, default: () => new Date() }
  })

  return connection.model('AuditLog', auditLogSchema)
}

// File - File metadata
export const createFileModel = (connection: mongoose.Connection) => {
  if (connection.models.File) return connection.models.File
  const fileSchema = new Schema(
    {
      name: { type: String, required: true },
      size: { type: Number, required: true },
      mime_type: { type: String, required: true },
      url: { type: String, required: true },
      uploaded_by: { type: Schema.Types.ObjectId, default: null },
      upload_date: { type: Date, default: () => new Date() }
    },
    { timestamps: true }
  )

  return connection.model('File', fileSchema)
}

// ResourceDefinition - Defines custom resources/schemas for a project
export const createResourceDefinitionModel = (connection: mongoose.Connection) => {
  if (connection.models.ResourceDefinition) return connection.models.ResourceDefinition
  const resourceDefinitionSchema = new Schema(
    {
      name: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[a-z0-9_]+$/ // slug format
      },
      displayName: { type: String, required: true },
      description: { type: String, default: null },
      fields: {
        type: Schema.Types.Mixed,
        required: true,
        default: []
      },
      relationships: {
        type: [{
          name: { type: String, required: true },
          type: { type: String, enum: ['oneToOne', 'oneToMany', 'manyToMany'], required: true },
          targetResource: { type: String, required: true },
          foreignKey: { type: String, default: null },
          through: { type: String, default: null },
          displayName: { type: String, default: null }
        }],
        default: []
      },
      permissions: {
        canCreate: [{ type: String }],
        canRead: [{ type: String }],
        canUpdate: [{ type: String }],
        canDelete: [{ type: String }]
      },
      rowLevelSecurity: {
        enabled: { type: Boolean, default: false },
        ownerField: { type: String, default: null },
        ownerOnly: { type: Boolean, default: false },
        teamField: { type: String, default: null }
      },
      softDelete: { type: Boolean, default: false },
      lookupField: { type: String, default: null },
      owner: { type: Schema.Types.ObjectId, default: null },
      is_active: { type: Boolean, default: true }
    },
    { timestamps: true }
  )

  return connection.model('ResourceDefinition', resourceDefinitionSchema)
}

// Webhook - External triggers (v2 with retry and delivery logs)
export const createWebhookModel = (connection: mongoose.Connection) => {
  if (connection.models.Webhook) return connection.models.Webhook
  const webhookSchema = new Schema(
    {
      name: { type: String, required: true },
      url: { type: String, required: true },
      events: [{
        type: String, enum: ['create', 'update', 'delete', 'all',
          'user.created', 'user.updated', 'user.deleted',
          'resource.created', 'resource.updated', 'resource.deleted',
          'auth.login', 'auth.signup', 'auth.failed',
          'auth.2fa_enabled', 'auth.2fa_disabled', 'auth.password_reset_requested',
          'auth.password_reset', 'auth.session.revoked', 'auth.sessions.revoked_all']
      }],
      resource: { type: String, default: 'all' },
      secret: { type: String, default: null },
      headers: { type: Schema.Types.Mixed, default: {} },
      retry: {
        enabled: { type: Boolean, default: true },
        maxAttempts: { type: Number, default: 5 },
        backoffMs: { type: Number, default: 1000 }  // Initial backoff
      },
      is_active: { type: Boolean, default: true },
      last_triggered: { type: Date, default: null },
      total_deliveries: { type: Number, default: 0 },
      total_failures: { type: Number, default: 0 }
    },
    { timestamps: true }
  )

  return connection.model('Webhook', webhookSchema)
}

// WebhookDeliveryLog - Tracks each webhook delivery attempt
export const createWebhookDeliveryLogModel = (connection: mongoose.Connection) => {
  if (connection.models.WebhookDeliveryLog) return connection.models.WebhookDeliveryLog
  const deliveryLogSchema = new Schema(
    {
      webhook_id: { type: Schema.Types.ObjectId, required: true, index: true },
      event: { type: String, required: true },
      resource: { type: String, default: null },
      payload: { type: Schema.Types.Mixed, default: {} },
      status: { type: String, enum: ['success', 'failed', 'pending', 'retrying'], default: 'pending' },
      response_status: { type: Number, default: null },
      response_body: { type: String, default: null },
      latency_ms: { type: Number, default: null },
      attempt: { type: Number, default: 1 },
      max_attempts: { type: Number, default: 5 },
      error: { type: String, default: null },
      next_retry_at: { type: Date, default: null }
    },
    { timestamps: true }
  )

  // Auto-expire logs after 30 days
  deliveryLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 })

  return connection.model('WebhookDeliveryLog', deliveryLogSchema)
}

// Message - Real-time chat & discussion
export const createMessageModel = (connection: mongoose.Connection) => {
  if (connection.models.Message) return connection.models.Message
  const messageSchema = new Schema(
    {
      resource: { type: String, default: 'project' }, // 'task', 'order', or 'project' for general chat
      resourceId: { type: Schema.Types.ObjectId, default: null },
      sender: { type: Schema.Types.ObjectId, required: true }, // PlatformUser or ProjectUser
      content: { type: String, required: true },
      attachments: [{ type: String }] // File URLs
    },
    { timestamps: true }
  )

  return connection.model('Message', messageSchema)
}

// Notification - In-app alerts for users
export const createNotificationModel = (connection: mongoose.Connection) => {
  if (connection.models.Notification) return connection.models.Notification
  const notificationSchema = new Schema(
    {
      recipient: { type: Schema.Types.ObjectId, required: true },
      title: { type: String, required: true },
      message: { type: String, required: true },
      type: { type: String, enum: ['info', 'warning', 'error', 'success'], default: 'info' },
      is_read: { type: Boolean, default: false },
      link: { type: String, default: null }
    },
    { timestamps: true }
  )

  return connection.model('Notification', notificationSchema)
}

// EdgeFunction - Serverless edge functions
export const createEdgeFunctionModel = (connection: mongoose.Connection) => {
  if (connection.models.EdgeFunction) return connection.models.EdgeFunction
  const edgeFunctionSchema = new Schema(
    {
      name: {
        type: String,
        required: true
      },
      label: {
        type: String,
        required: true
      },
      description: {
        type: String,
        default: null
      },
      code: {
        type: String,
        required: true
      },
      language: {
        type: String,
        enum: ['javascript', 'typescript'],
        default: 'javascript'
      },
      timeout_ms: {
        type: Number,
        default: 30000,
        min: 1000,
        max: 300000
      },
      memory_mb: {
        type: Number,
        default: 128,
        min: 128,
        max: 3008
      },
      triggers: {
        http: {
          enabled: { type: Boolean, default: false },
          method: { type: String, enum: ['GET', 'POST', 'PUT', 'DELETE'], default: 'POST' },
          public: { type: Boolean, default: false }
        },
        webhooks: {
          enabled: { type: Boolean, default: false },
          events: [{ type: String }],
          resources: [{ type: String }]
        },
        cron: {
          enabled: { type: Boolean, default: false },
          schedule: { type: String, default: null },
          timezone: { type: String, default: 'UTC' }
        },
        auth: {
          enabled: { type: Boolean, default: false },
          events: [{ type: String }]
        }
      },
      environment: {
        type: String,
        enum: ['production', 'development'],
        default: 'production'
      },
      require_secrets: [{ type: String }],
      is_active: {
        type: Boolean,
        default: true
      },
      is_public: {
        type: Boolean,
        default: false
      },
      version: {
        type: Number,
        default: 1
      },
      last_executed_at: {
        type: Date,
        default: null
      },
      last_error_at: {
        type: Date,
        default: null
      },
      total_invocations: {
        type: Number,
        default: 0
      },
      total_errors: {
        type: Number,
        default: 0
      },
      avg_execution_time_ms: {
        type: Number,
        default: 0
      },
      function_id: {
        type: String,
        required: true,
        unique: true
      },
      endpoint_url: {
        type: String,
        required: true
      },
      webhook_secret: {
        type: String,
        required: true
      }
    },
    {
      timestamps: {
        createdAt: 'created_at',
        updatedAt: 'updated_at'
      }
    }
  )

  // Unique index: name per project
  edgeFunctionSchema.index({ name: 1 }, { unique: true })

  // Index for fetching active functions
  edgeFunctionSchema.index({ is_active: 1 })

  // Index for finding webhook triggers
  edgeFunctionSchema.index({ 'triggers.webhooks.enabled': 1 })

  // Index for finding cron triggers
  edgeFunctionSchema.index({ 'triggers.cron.enabled': 1 })

  // Index for finding auth triggers
  edgeFunctionSchema.index({ 'triggers.auth.enabled': 1 })

  return connection.model('EdgeFunction', edgeFunctionSchema)
}

// Session - Auth sessions with device intelligence
export const createSessionModel = (connection: mongoose.Connection) => {
  if (connection.models.Session) return connection.models.Session
  const sessionSchema = new Schema(
    {
      user_id: { type: Schema.Types.ObjectId, required: true, index: true },
      refresh_token_hash: { type: String, default: null },
      type: { type: String, enum: ['auth', '2fa_setup', 'password_reset', 'magic_link'], default: 'auth' },
      data: { type: Schema.Types.Mixed, default: {} },
      // Device intelligence
      ip: { type: String, default: null },
      user_agent: { type: String, default: null },
      device_name: { type: String, default: null },
      device_id: { type: String, default: null },
      device_type: { type: String, enum: ['desktop', 'mobile', 'tablet', 'bot', 'unknown'], default: 'unknown' },
      user_email: { type: String, default: null },
      user_name: { type: String, default: null },
      // Location (populated if geo-detection available)
      location: {
        city: { type: String, default: null },
        country: { type: String, default: null },
        country_code: { type: String, default: null }
      },
      // Trust & activity
      is_trusted: { type: Boolean, default: false },
      is_revoked: { type: Boolean, default: false },
      last_active: { type: Date, default: () => new Date() },
      first_seen_at: { type: Date, default: () => new Date() },
      expires_at: { type: Date, required: true, index: { expires: 0 } }
    },
    { timestamps: true }
  )

  sessionSchema.index({ device_id: 1 })
  sessionSchema.index({ is_revoked: 1 })

  return connection.model('Session', sessionSchema)
}

// MagicLinkToken - Passwordless auth tokens
export const createMagicLinkTokenModel = (connection: mongoose.Connection) => {
  if (connection.models.MagicLinkToken) return connection.models.MagicLinkToken
  const magicLinkTokenSchema = new Schema(
    {
      email: { type: String, required: true, lowercase: true, trim: true, index: true },
      token_hash: { type: String, required: true, unique: true },
      used: { type: Boolean, default: false },
      used_at: { type: Date, default: null },
      expires_at: { type: Date, required: true, index: { expires: 0 } }
    },
    { timestamps: true }
  )

  return connection.model('MagicLinkToken', magicLinkTokenSchema)
}

// TokenRevocationList - Blacklisted tokens
export const createTokenRevocationListModel = (connection: mongoose.Connection) => {
  if (connection.models.TokenRevocationList) return connection.models.TokenRevocationList
  const tokenRevocationListSchema = new Schema(
    {
      token_hash: { type: String, required: true, unique: true, index: true },
      user_id: { type: Schema.Types.ObjectId, default: null },
      reason: {
        type: String,
        enum: ['logout', 'password_change', 'compromised', 'manual_revoke', 'session_revoke', 'key_rotation'],
        default: 'manual_revoke'
      },
      revoked_by: { type: String, default: 'system' },
      expires_at: { type: Date, required: true, index: { expires: 0 } }
    },
    { timestamps: true }
  )

  return connection.model('TokenRevocationList', tokenRevocationListSchema)
}

// SuspiciousActivity - Proactive security detection
export const createSuspiciousActivityModel = (connection: mongoose.Connection) => {
  if (connection.models.SuspiciousActivity) return connection.models.SuspiciousActivity
  const suspiciousActivitySchema = new Schema(
    {
      user_id: { type: Schema.Types.ObjectId, default: null, index: true },
      email: { type: String, default: null },
      type: {
        type: String,
        enum: [
          'multiple_failed_logins',
          'new_country_login',
          'new_device_login',
          'rapid_sessions',
          'impossible_travel',
          'brute_force_detected',
          'account_locked'
        ],
        required: true
      },
      ip: { type: String, default: null },
      user_agent: { type: String, default: null },
      device_name: { type: String, default: null },
      country: { type: String, default: null },
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
      },
      action_taken: {
        type: String,
        enum: ['none', 'alert', 'require_verification', 'lock_account', 'block_ip'],
        default: 'alert'
      },
      details: { type: Schema.Types.Mixed, default: {} },
      resolved: { type: Boolean, default: false },
      resolved_at: { type: Date, default: null },
      resolved_by: { type: String, default: null }
    },
    { timestamps: true }
  )

  suspiciousActivitySchema.index({ type: 1, severity: 1 })
  suspiciousActivitySchema.index({ resolved: 1 })

  return connection.model('SuspiciousActivity', suspiciousActivitySchema)
}
export const createAuthCodeModel = (connection: mongoose.Connection) => {
  if (connection.models.AuthCode) return connection.models.AuthCode
  const authCodeSchema = new Schema(
    {
      code: {
        type: String,
        required: true,
        unique: true
      },
      user_id: {
        type: Schema.Types.ObjectId,
        required: true,
        ref: 'ProjectUser'
      },
      client_id: {
        type: String,
        required: false
      },
      redirect_uri: {
        type: String,
        required: true
      },
      expires_at: {
        type: Date,
        required: true
      },
      is_used: {
        type: Boolean,
        default: false
      },
      session_id: {
        type: Schema.Types.ObjectId,
        required: false
      }
    },
    { timestamps: true }
  )

  return connection.model('AuthCode', authCodeSchema)
}

// FunctionInvocationLog - Records each execution of an edge function
export const createInvocationLogModel = (connection: mongoose.Connection) => {
  if (connection.models.FunctionInvocationLog) return connection.models.FunctionInvocationLog
  const invocationLogSchema = new Schema(
    {
      function_id: {
        type: Schema.Types.ObjectId,
        ref: 'EdgeFunction',
        required: true,
        index: true
      },
      trigger_type: {
        type: String,
        enum: ['http', 'webhook', 'cron', 'auth'],
        required: true
      },
      trigger_event: { type: String, default: null },
      trigger_resource: { type: String, default: null },
      request_id: { type: String, required: true, index: true },
      request: { type: Schema.Types.Mixed, default: null },
      http_method: { type: String, default: null },
      http_path: { type: String, default: null },
      status: {
        type: String,
        enum: ['pending', 'success', 'error', 'timeout'],
        required: true,
        index: true
      },
      execution_time_ms: { type: Number, required: true },
      memory_used_mb: { type: Number, default: null },
      result: { type: Schema.Types.Mixed, default: null },
      response: { type: Schema.Types.Mixed, default: null },
      error_message: { type: Schema.Types.Mixed, default: null },
      error_stack: { type: String, default: null },
      logs: { type: Schema.Types.Mixed, default: [] },
      version: { type: Number, default: 1 },
      created_at: {
        type: Date,
        default: Date.now,
        index: true
      }
    },
    { timestamps: false }
  )

  // Auto-expire logs after 30 days
  invocationLogSchema.index({ created_at: 1 }, { expireAfterSeconds: 2592000 })

  return connection.model('FunctionInvocationLog', invocationLogSchema)
}

// EmailTemplate - Customizable email templates per project
export const createEmailTemplateModel = (connection: mongoose.Connection) => {
  if (connection.models.EmailTemplate) return connection.models.EmailTemplate
  const emailTemplateSchema = new Schema(
    {
      projectId: {
        type: Schema.Types.ObjectId,
        required: true,
        index: true
      },
      type: {
        type: String,
        enum: ['verification', 'password_reset', 'magic_link', 'role_change', 'project_invitation', 'signup_confirmation'],
        required: true
      },
      subjectTemplate: {
        type: String,
        required: true,
        maxlength: 500
      },
      htmlTemplate: {
        type: String,
        required: true,
        maxlength: 50000
      },
      plainTextTemplate: {
        type: String,
        default: null,
        maxlength: 10000
      },
      variables: {
        available: {
          type: [String],
          default: []
        },
        examples: {
          type: Schema.Types.Mixed,
          default: {}
        }
      },
      isCustom: {
        type: Boolean,
        default: false,
        index: true
      },
      isActive: {
        type: Boolean,
        default: true
      },
      createdBy: {
        type: Schema.Types.ObjectId,
        default: null
      }
    },
    { timestamps: true }
  )

  // Compound index for fast lookups
  emailTemplateSchema.index({ projectId: 1, type: 1 })

  return connection.model('EmailTemplate', emailTemplateSchema)
}
