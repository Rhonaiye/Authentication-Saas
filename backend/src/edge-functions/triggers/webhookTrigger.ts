import mongoose from 'mongoose'
import { v4 as uuidv4 } from 'uuid'

/**
 * Webhook Trigger Handler: Dispatches edge functions on resource create/update/delete events
 * Features:
 * - Fire-and-forget async execution
 * - Event and resource filtering
 * - Invocation log creation
 * - Error handling
 */
export const dispatchFunctionOnWebhook = async (options: {
  edgeFunctionModel: mongoose.Model<any>
  invocationLogModel: mongoose.Model<any>
  event: 'created' | 'updated' | 'deleted'
  resource: string
  data: any
  projectId: string
  executionQueue?: (taskId: string) => Promise<void>
}): Promise<void> => {
  const { edgeFunctionModel, invocationLogModel, event, resource, data, projectId, executionQueue } = options

  try {
    // Find all active edge functions with webhook triggers matching this event/resource
    const functions = await edgeFunctionModel.find({
      project_id: projectId,
      is_active: true,
      'triggers.webhooks.enabled': true,
      $and: [
        {
          $or: [
            { 'triggers.webhooks.events': event },
            { 'triggers.webhooks.events': `resource.${event}` },
            { 'triggers.webhooks.resources': resource },
            { 'triggers.webhooks.resources': '*' }
          ]
        }
      ]
    })

    if (functions.length === 0) {
      return
    }

    console.log(
      `[WebhookTrigger] Found ${functions.length} functions to execute for ${resource}.${event}`
    )

    // Queue each function execution
    for (const fn of functions) {
      const requestId = uuidv4()

      try {
        // Create invocation log
        const invocationLog = await invocationLogModel.create({
          project_id: projectId,
          function_id: fn._id,
          trigger_type: 'webhook',
          trigger_event: event,
          trigger_resource: resource,
          request_id: requestId,
          status: 'pending',
          execution_time_ms: 0,
          version: fn.version
        })

        // Queue execution if execution queue provided
        if (executionQueue) {
          // Execute asynchronously without blocking
          setImmediate(async () => {
            try {
              await executionQueue(invocationLog._id.toString())
            } catch (error) {
              console.error(`[WebhookTrigger] Error executing function ${fn.name}:`, error)
            }
          })
        }

        console.log(
          `[WebhookTrigger] Queued function ${fn.name} for execution (requestId: ${requestId})`
        )
      } catch (error) {
        console.error(`[WebhookTrigger] Error queueing function ${fn.name}:`, error)
      }
    }
  } catch (error) {
    console.error('[WebhookTrigger] Error dispatching webhook functions:', error)
  }
}
