import mongoose, { Schema, Document } from 'mongoose'

export interface IEdgeFunction extends Document {
  // Metadata
  project_id: mongoose.Types.ObjectId | string
  name: string
  label: string
  description?: string

  // Code
  code: string
  language: 'javascript' | 'typescript'

  // Execution Config
  timeout_ms: number
  memory_mb: number

  // Triggers
  triggers: {
    http: {
      enabled: boolean
      method: 'GET' | 'POST' | 'PUT' | 'DELETE'
      public: boolean
    }
    webhooks: {
      enabled: boolean
      events: string[]
      resources: string[]
    }
    cron: {
      enabled: boolean
      schedule?: string
      timezone?: string
    }
    auth: {
      enabled: boolean
      events: string[]
    }
  }

  // Environment
  environment: 'production' | 'development'
  require_secrets: string[]

  // Status & Monitoring
  is_active: boolean
  is_public: boolean
  version: number

  // Timestamps
  created_at: Date
  updated_at: Date
  last_executed_at?: Date
  last_error_at?: Date

  // Metrics
  total_invocations: number
  total_errors: number
  avg_execution_time_ms: number

  // Auto-generated
  function_id: string
  endpoint_url: string
  webhook_secret: string
}

const edgeFunctionSchema = new Schema(
  {
    project_id: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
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

// Unique index: project_id + name
edgeFunctionSchema.index({ project_id: 1, name: 1 }, { unique: true })

// Index for fetching functions by project
edgeFunctionSchema.index({ project_id: 1, is_active: 1 })

// Index for finding webhook triggers
edgeFunctionSchema.index({ project_id: 1, 'triggers.webhooks.enabled': 1 })

// Index for finding cron triggers
edgeFunctionSchema.index({ project_id: 1, 'triggers.cron.enabled': 1 })

// Index for finding auth triggers
edgeFunctionSchema.index({ project_id: 1, 'triggers.auth.enabled': 1 })

const EdgeFunction = mongoose.model<IEdgeFunction>('EdgeFunction', edgeFunctionSchema)

export default EdgeFunction
