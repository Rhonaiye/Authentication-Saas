import mongoose, { Schema, Document } from 'mongoose'

export interface IApiRequestLog extends Document {
    project_id: mongoose.Types.ObjectId | string
    user_id?: string
    method: string
    path: string
    status_code: number
    response_time_ms: number
    ip: string
    user_agent?: string
    request_body?: any
    response_body?: any
    request_headers?: any
    response_headers?: any
    timestamp: Date
}

const apiRequestLogSchema = new Schema({
    project_id: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    user_id: { type: String, index: true },
    method: { type: String, required: true },
    path: { type: String, required: true },
    status_code: { type: Number, required: true },
    response_time_ms: { type: Number, required: true },
    ip: { type: String },
    user_agent: { type: String },
    request_body: { type: Schema.Types.Mixed },
    response_body: { type: Schema.Types.Mixed },
    request_headers: { type: Schema.Types.Mixed },
    response_headers: { type: Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now, index: true }
}, { expires: '3 days' }) // Reduced retention for detailed logs to save space

const ApiRequestLog = mongoose.model<IApiRequestLog>('ApiRequestLog', apiRequestLogSchema)

export default ApiRequestLog
