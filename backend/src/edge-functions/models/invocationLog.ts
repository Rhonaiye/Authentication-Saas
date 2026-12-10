import { Schema, model, Document, Types } from 'mongoose'
import mongoose from 'mongoose'

export interface IFunctionInvocationLog extends Document {
  project_id: mongoose.Types.ObjectId | string
  function_id: mongoose.Types.ObjectId | string

  // Trigger Info
  trigger_type: 'http' | 'webhook' | 'cron' | 'auth'
  trigger_event?: string
  trigger_resource?: string

  // Request Data
  request_id: string
  request?: any
  http_method?: string
  http_path?: string

  // Execution
  status: 'pending' | 'success' | 'error' | 'timeout'
  execution_time_ms: number
  memory_used_mb?: number

  // Output
  result?: any
  response?: any
  error_message?: string
  error_stack?: string
  logs?: any[]

  // Metadata
  version: number
  created_at: Date
}

const functionInvocationLogSchema = new Schema(
  {
    project_id: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    function_id: {
      type: Schema.Types.ObjectId,
      ref: 'EdgeFunction',
      required: true
    },
    trigger_type: {
      type: String,
      enum: ['http', 'webhook', 'cron', 'auth'],
      required: true
    },
    trigger_event: {
      type: String,
      default: null
    },
    trigger_resource: {
      type: String,
      default: null
    },
    request_id: {
      type: String,
      required: true
    },
    request: {
      type: Schema.Types.Mixed,
      default: null
    },
    response: {
      type: Schema.Types.Mixed,
      default: null
    },
    error_stack: {
      type: String,
      default: null
    },
    http_method: {
      type: String,
      default: null
    },
    http_path: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'error', 'timeout'],
      required: true
    },
    execution_time_ms: {
      type: Number,
      required: true
    },
    memory_used_mb: {
      type: Number,
      default: null
    },
    result: {
      type: Schema.Types.Mixed,
      default: null
    },
    error_message: {
      type: String,
      default: null
    },
    error_stack: {
      type: String,
      default: null
    },
    logs: {
      type: Schema.Types.Mixed,
      default: []
    },
    version: {
      type: Number,
      required: true
    },
    created_at: {
      type: Date,
      default: Date.now,
      expires: 2592000 // TTL index: auto-delete after 30 days
    }
  },
  {
    timestamps: false
  }
)

// Index for efficient querying by project + function + created_at
functionInvocationLogSchema.index({ project_id: 1, function_id: 1, created_at: -1 })

// Index for TTL auto-deletion
functionInvocationLogSchema.index({ created_at: 1 }, { expireAfterSeconds: 2592000 })

// Index for finding errors
functionInvocationLogSchema.index({ project_id: 1, function_id: 1, status: 1 })

const FunctionInvocationLog = mongoose.model<IFunctionInvocationLog>(
  'FunctionInvocationLog',
  functionInvocationLogSchema
)

export default FunctionInvocationLog
