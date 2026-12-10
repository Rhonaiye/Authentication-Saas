import mongoose, { Schema, Document } from 'mongoose'

export interface IUsageTracker extends Document {
    project_id: mongoose.Types.ObjectId | string
    period: string // e.g. '2026-02'
    api_calls: number
    storage_bytes: number
    project_users: number
    resources_count: number
    avg_response_time_ms: number
    max_response_time_ms: number
    total_response_time_ms: number
    failed_calls: number
    // Function metrics
    function_invocations: number
    function_execution_time_ms: number
    function_max_execution_time_ms: number
    function_errors: number
    updated_at: Date
}

const usageTrackerSchema = new Schema({
    project_id: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    period: { type: String, required: true },
    api_calls: { type: Number, default: 0 },
    failed_calls: { type: Number, default: 0 },
    storage_bytes: { type: Number, default: 0 },
    project_users: { type: Number, default: 0 },
    resources_count: { type: Number, default: 0 },
    avg_response_time_ms: { type: Number, default: 0 },
    max_response_time_ms: { type: Number, default: 0 },
    total_response_time_ms: { type: Number, default: 0 },
    // Function metrics
    function_invocations: { type: Number, default: 0 },
    function_execution_time_ms: { type: Number, default: 0 },
    function_max_execution_time_ms: { type: Number, default: 0 },
    function_errors: { type: Number, default: 0 },
    updated_at: { type: Date, default: Date.now }
})

// Unique index for project + period
usageTrackerSchema.index({ project_id: 1, period: 1 }, { unique: true })

const UsageTracker = mongoose.model<IUsageTracker>('UsageTracker', usageTrackerSchema)

export default UsageTracker
