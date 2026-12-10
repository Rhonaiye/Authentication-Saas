import axios from 'axios'
import CryptoJS from 'crypto-js'
import mongoose from 'mongoose'

/**
 * Webhook Service v2
 * Features: retry logic with exponential backoff, HMAC signature verification,
 * delivery logging, custom headers, and comprehensive event support.
 */

/**
 * Dispatch webhooks for project resource events
 * Now supports: retry logic, delivery logging, custom headers, expanded events
 */
export const dispatchWebhook = async (
    webhookModel: mongoose.Model<any>,
    event: string,
    resource: string,
    data: any,
    deliveryLogModel?: mongoose.Model<any>
): Promise<void> => {
    try {
        const filter = {
            is_active: true,
            $and: [
                {
                    $or: [
                        { events: 'all' },
                        { events: event },
                        { events: `resource.${event}d` },
                        { events: `${resource}.${event}d` } // e.g., user.created
                    ]
                },
                {
                    $or: [
                        { resource: 'all' },
                        { resource: resource }
                    ]
                }
            ]
        }

        // Find active webhooks matching this event and resource
        const webhooks = await webhookModel.find(filter)

        if (webhooks.length === 0) return

        const payload = {
            event,
            resource,
            data: sanitizePayload(data),
            timestamp: new Date().toISOString(),
            delivery_id: new mongoose.Types.ObjectId().toString()
        }

        // Dispatch all webhooks (fire-and-forget with retry)
        webhooks.forEach(webhook => {
            deliverWebhook(webhook, payload, deliveryLogModel, 1)
        })
    } catch (error) {
        console.error('Error in dispatchWebhook service:', error)
    }
}

/**
 * Deliver a single webhook with retry logic
 */
const deliverWebhook = async (
    webhook: any,
    payload: any,
    deliveryLogModel?: mongoose.Model<any>,
    attempt: number = 1
): Promise<void> => {
    const startTime = Date.now()
    let deliveryLog: any = null

    // Create delivery log entry
    if (deliveryLogModel) {
        try {
            deliveryLog = await deliveryLogModel.create({
                webhook_id: webhook._id,
                event: payload.event,
                resource: payload.resource,
                payload: payload,
                status: 'pending',
                attempt,
                max_attempts: webhook.retry?.maxAttempts || 5
            })
        } catch (e) {
            // Don't fail if logging fails
        }
    }

    try {
        const payloadString = JSON.stringify(payload)

        const headers: any = {
            'Content-Type': 'application/json',
            'X-SpakCloud-Event': payload.event,
            'X-SpakCloud-Resource': payload.resource,
            'X-SpakCloud-Delivery': payload.delivery_id,
            'X-SpakCloud-Attempt': String(attempt),
            ...(webhook.headers || {})
        }

        // HMAC Signature
        if (webhook.secret) {
            const signature = CryptoJS.HmacSHA256(payloadString, webhook.secret).toString()
            headers['X-SpakCloud-Signature'] = `sha256=${signature}`
        }

        const response = await axios.post(webhook.url, payload, {
            headers,
            timeout: 10000 // 10 second timeout
        })

        const latencyMs = Date.now() - startTime

        // Update delivery log to success
        if (deliveryLog && deliveryLogModel) {
            await deliveryLogModel.findByIdAndUpdate(deliveryLog._id, {
                status: 'success',
                response_status: response.status,
                response_body: JSON.stringify(response.data).substring(0, 1000),
                latency_ms: latencyMs
            })
        }

        // Update webhook stats
        await webhook.updateOne({
            $set: { last_triggered: new Date() },
            $inc: { total_deliveries: 1 }
        })

    } catch (err: any) {
        const latencyMs = Date.now() - startTime
        const maxAttempts = webhook.retry?.maxAttempts || 5
        const retryEnabled = webhook.retry?.enabled !== false
        const shouldRetry = retryEnabled && attempt < maxAttempts

        // Calculate next retry time with exponential backoff
        const baseBackoff = webhook.retry?.backoffMs || 1000
        const nextRetryMs = baseBackoff * Math.pow(2, attempt - 1) // 1s, 2s, 4s, 8s, 16s...
        const nextRetryAt = shouldRetry ? new Date(Date.now() + nextRetryMs) : null

        // Update delivery log
        if (deliveryLog && deliveryLogModel) {
            await deliveryLogModel.findByIdAndUpdate(deliveryLog._id, {
                status: shouldRetry ? 'retrying' : 'failed',
                response_status: err.response?.status || null,
                response_body: err.response?.data ? JSON.stringify(err.response.data).substring(0, 1000) : null,
                latency_ms: latencyMs,
                error: err.message,
                next_retry_at: nextRetryAt
            }).catch(() => { })
        }

        if (shouldRetry) {
            console.warn(`Webhook retry ${attempt}/${maxAttempts} for ${webhook.url} in ${nextRetryMs}ms`)
            setTimeout(() => {
                deliverWebhook(webhook, payload, deliveryLogModel, attempt + 1)
            }, nextRetryMs)
        } else {
            console.error(`Webhook delivery failed permanently for ${webhook.url} after ${attempt} attempts:`, err.message)
            // Update webhook failure stats
            await webhook.updateOne({
                $inc: { total_failures: 1 }
            }).catch(() => { })
        }
    }
}

/**
 * Sanitize payload to prevent circular references and overly large payloads
 */
const sanitizePayload = (data: any): any => {
    try {
        const obj = data.toObject ? data.toObject() : data
        const str = JSON.stringify(obj)
        // Truncate to 50KB max
        if (str.length > 50000) {
            return { _id: obj._id, _truncated: true, _reason: 'Payload exceeds 50KB limit' }
        }
        return JSON.parse(str)
    } catch {
        return { _error: 'Failed to serialize payload' }
    }
}

/**
 * Dispatch an auth event (user.created, auth.login, etc.)
 */
export const dispatchAuthEvent = async (
    webhookModel: mongoose.Model<any>,
    event: string,
    userData: any,
    deliveryLogModel?: mongoose.Model<any>
): Promise<void> => {
    try {
        // Match webhooks that:
        // 1. Are active
        // 2. Match the event (or 'all')
        // 3. Match the resource 'auth' OR 'all' OR 'user' (since auth events are user-centric)
        const webhooks = await webhookModel.find({
            is_active: true,
            $and: [
                {
                    $or: [
                        { events: 'all' },
                        { events: event }
                    ]
                },
                {
                    $or: [
                        { resource: 'all' },
                        { resource: 'auth' },
                        { resource: 'user' }
                    ]
                }
            ]
        })

        if (webhooks.length === 0) return

        const payload = {
            event,
            resource: 'user', // Match user-scoped webhooks
            data: {
                userId: String(userData?._id || userData?.id || userData?.userId || 'anonymous'),
                email: userData?.email,
                role: userData?.role || 'guest',
                action: event,
                metadata: userData?.metadata || {}
            },
            timestamp: new Date().toISOString(),
            delivery_id: new mongoose.Types.ObjectId().toString()
        }

        webhooks.forEach(webhook => {
            deliverWebhook(webhook, payload, deliveryLogModel, 1)
        })
    } catch (error) {
        console.error('Error in dispatchAuthEvent:', error)
    }
}
