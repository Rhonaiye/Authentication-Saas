import mongoose from 'mongoose'
import { v4 as uuidv4 } from 'uuid'

/**
 * Auth Event Trigger Handler: Dispatches edge functions on auth events
 * Features:
 * - Fire-and-forget async execution
 * - Auth event filtering (user.created, auth.login, etc.)
 * - Invocation log creation
 * - Error handling
 */
export const dispatchFunctionOnAuthEvent = async (options: {
  edgeFunctionModel: mongoose.Model<any>
  invocationLogModel: mongoose.Model<any>
  event: string // 'user.created', 'auth.login', 'auth.signup', etc.
  userData: any
  projectId: string
  executionQueue?: (taskId: string) => Promise<void>
}): Promise<void> => {
  const { edgeFunctionModel, invocationLogModel, event, userData, projectId, executionQueue } = options

  try {
    // Find all active edge functions with auth triggers matching this event
    const functions = await edgeFunctionModel.find({
      project_id: projectId,
      is_active: true,
      'triggers.auth.enabled': true,
      'triggers.auth.events': event
    })

    if (functions.length === 0) {
      return
    }

    console.log(`[AuthTrigger] Found ${functions.length} functions to execute for auth event: ${event}`)

    // Queue each function execution
    for (const fn of functions) {
      const requestId = uuidv4()

      try {
        // Create invocation log
        const invocationLog = await invocationLogModel.create({
          project_id: projectId,
          function_id: fn._id,
          trigger_type: 'auth',
          trigger_event: event,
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
              console.error(`[AuthTrigger] Error executing function ${fn.name}:`, error)
            }
          })
        }

        console.log(
          `[AuthTrigger] Queued function ${fn.name} for execution (requestId: ${requestId})`
        )
      } catch (error) {
        console.error(`[AuthTrigger] Error queueing function ${fn.name}:`, error)
      }
    }
  } catch (error) {
    console.error('[AuthTrigger] Error dispatching auth event functions:', error)
  }
}
