import { Response, NextFunction } from 'express'
import { AuthRequest } from './authMiddleware'
import UsageTracker from '@/platform/models/usageTracker'
import ApiRequestLog from '@/platform/models/apiRequestLog'
import { emitNewRequest, emitMetricsUpdate } from '@/realtime/broadcasts/analyticsEmitter'

const MAX_REQUEST_SIZE = 5 * 1024 // 5KB
const MAX_RESPONSE_SIZE = 10 * 1024 // 10KB

// Headers to exclude from logging (sensitive data)
const EXCLUDED_HEADERS = [
    'authorization',
    'cookie',
    'x-api-key',
    'x-auth-token',
    'set-cookie',
    'authentication',
    'proxy-authorization',
    'www-authenticate'
]

/**
 * Sanitize and truncate request body for storage
 */
function sanitizeRequestBody(body: any): { body: any; truncated: boolean } {
    try {
        const bodyStr = JSON.stringify(body || {})
        if (bodyStr.length > MAX_REQUEST_SIZE) {
            return {
                body: JSON.parse(bodyStr.substring(0, MAX_REQUEST_SIZE)),
                truncated: true
            }
        }
        return { body: body || {}, truncated: false }
    } catch (err) {
        return { body: String(body || '').substring(0, MAX_REQUEST_SIZE), truncated: false }
    }
}

/**
 * Safe JSON parsing with fallback
 */
function safeParseJson(str: string): any {
    try {
        return JSON.parse(str)
    } catch {
        return str
    }
}

/**
 * Filter and sanitize headers, removing sensitive data
 */
function sanitizeHeaders(headers: any): Record<string, any> {
    if (!headers) return {}
    const sanitized: Record<string, any> = {}
    for (const [key, value] of Object.entries(headers)) {
        if (!EXCLUDED_HEADERS.includes(key.toLowerCase())) {
            sanitized[key] = value
        }
    }
    return sanitized
}

/**
 * Middleware to track API usage per project.
 * Increments the api_calls counter for the current project and month.
 */
export const analyticsMiddleware = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    const projectId = req.params.projectId || req.params.id

    if (!projectId) {
        return next()
    }

    const startTime = Date.now()

    // Capture request data
    const requestHeaders = sanitizeHeaders(req.headers)
    const { body: requestBody, truncated: requestTruncated } = sanitizeRequestBody(req.body)

    // Capture response body
    let responseBody: any = null
    let responseTruncated = false
    let responseHeaders: Record<string, any> = {}

    const originalSend = res.send

    res.send = function (data: any) {
        // Capture response headers (excluding sensitive ones)
        responseHeaders = sanitizeHeaders(res.getHeaders())

        // Capture response body
        try {
            const bodyStr = typeof data === 'string' ? data : JSON.stringify(data)
            if (bodyStr.length > MAX_RESPONSE_SIZE) {
                responseTruncated = true
                responseBody = safeParseJson(bodyStr.substring(0, MAX_RESPONSE_SIZE))
            } else {
                responseBody = safeParseJson(bodyStr)
            }
        } catch (err) {
            responseBody = String(data).substring(0, MAX_RESPONSE_SIZE)
        }

        return originalSend.call(this, data)
    }

    res.on('finish', () => {
        const duration = Date.now() - startTime
        const currentPeriod = new Date().toISOString().substring(0, 7)
        const isError = res.statusCode >= 400
        const isFunctionEndpoint = req.path?.includes('/functions/') && req.method !== 'GET'

        // Prepare error details if request failed
        let errorDetails = null
        if (isError && responseBody) {
            errorDetails = {
                message: typeof responseBody === 'object' ? responseBody.error : responseBody,
                stack: typeof responseBody === 'object' ? responseBody.stack : undefined
            }
        }

        // 1. Log individual request for time-series / history
        ApiRequestLog.create({
            project_id: projectId,
            user_id: req.user?.userId,
            method: req.method,
            path: req.path,
            status_code: res.statusCode,
            response_time_ms: duration,
            ip: req.ip,
            user_agent: req.get('user-agent'),
            request_headers: requestHeaders,
            request_body: requestBody,
            response_headers: responseHeaders,
            response_body: responseBody,
            timestamp: new Date()
        }).then(log => {
            // Emit real-time update to connected clients
            emitNewRequest(projectId, {
                _id: log._id.toString(),
                method: log.method,
                path: log.path,
                status_code: log.status_code,
                response_time_ms: log.response_time_ms,
                timestamp: log.timestamp.toISOString(),
                ip: log.ip
            })
        }).catch(err => console.error('Error logging API request:', err))

        // 2. Update monthly aggregate
        const updateObj: any = {
            $inc: {
                api_calls: 1,
                total_response_time_ms: duration,
                failed_calls: isError ? 1 : 0
            },
            $max: { max_response_time_ms: duration },
            $set: { updated_at: new Date() }
        }

        // 3. Track function execution metrics if this is a function endpoint
        if (isFunctionEndpoint) {
            updateObj.$inc.function_invocations = 1
            updateObj.$inc.function_execution_time_ms = duration
            if (isError) {
                updateObj.$inc.function_errors = 1
            }
            updateObj.$max.function_max_execution_time_ms = duration
        }

        UsageTracker.findOneAndUpdate(
            { project_id: projectId, period: currentPeriod },
            updateObj,
            { upsert: true, new: true }
        ).then(doc => {
            if (doc && doc.api_calls > 0) {
                doc.avg_response_time_ms = doc.total_response_time_ms / doc.api_calls
                doc.save().then(() => {
                    // Emit metrics update to connected clients
                    emitMetricsUpdate(projectId, {
                        api_calls_recent: doc.api_calls,
                        failed_calls_recent: doc.failed_calls || 0,
                        avg_response_time_ms: doc.avg_response_time_ms,
                        timestamp: new Date().toISOString()
                    })
                }).catch(e => console.error('Error saving metrics:', e))
            }
        }).catch(err => console.error('Error updating analytics metrics:', err))
    })

    next()
}
