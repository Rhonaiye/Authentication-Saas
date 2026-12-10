import { Router, Response } from 'express'
import { AuthRequest, authMiddleware } from '@/core/authMiddleware'
import EdgeFunction from '../models/function'
import FunctionInvocationLog from '../models/invocationLog'
import FunctionSecret from '../models/secret'
import { SandboxExecutor } from '../runtime/sandboxExecutor'
import { EnvironmentInjector } from '../runtime/environmentInjector'
import { v4 as uuidv4 } from 'uuid'

const endpointRouter = Router()

/**
 * Auto-generated HTTP Endpoint Handler
 * Matches: GET/POST /api/projects/:projectId/functions/:function_id
 */
async function handleFunctionEndpoint(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { projectId, function_id } = req.params

    // Find function by function_id (not MongoDB _id)
    const fn = await EdgeFunction.findOne({
      project_id: projectId,
      function_id,
      is_active: true
    })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    // Check if HTTP trigger is enabled
    if (!fn.triggers.http.enabled) {
      res.status(403).json({ error: 'HTTP trigger is not enabled for this function' })
      return
    }

    // Check HTTP method
    const method = req.method.toUpperCase()
    const allowedMethod = fn.triggers.http.method

    if (method !== allowedMethod) {
      res.status(405).json({ error: `Method ${method} not allowed. Only ${allowedMethod} is allowed.` })
      return
    }

    // Check if function is public or requires authentication
    if (!fn.triggers.http.public && !req.user) {
      res.status(401).json({ error: 'Authentication required' })
      return
    }

    // Validate code
    const validationError = SandboxExecutor.validateCode(fn.code)
    if (validationError) {
      res.status(500).json({ error: 'Function code validation failed' })
      return
    }

    const requestId = uuidv4()

    // Get and inject secrets
    const secrets = await EnvironmentInjector.injectSecrets({
      projectId,
      function: fn,
      secretModel: FunctionSecret
    })

    // Execute function
    const startTime = Date.now()
    const executionResult = await SandboxExecutor.execute({
      code: fn.code,
      functionId: fn._id.toString(),
      trigger: {
        type: 'http',
        data: req.body,
        method: method,
        path: req.path,
        headers: req.headers
      },
      secrets,
      timeout_ms: fn.timeout_ms,
      context: {
        userId: req.user?.userId,
        projectId,
        requestId
      }
    })

    const execution_time_ms = Date.now() - startTime

    // Create invocation log
    try {
      await FunctionInvocationLog.create({
        project_id: projectId,
        function_id: fn._id,
        trigger_type: 'http',
        request_id: requestId,
        http_method: method,
        http_path: req.path,
        status: executionResult.status,
        execution_time_ms,
        result: executionResult.result,
        error_message: executionResult.error,
        error_stack: executionResult.error_stack,
        logs: executionResult.logs,
        version: fn.version
      })

      // Update function metrics
      await EdgeFunction.updateOne(
        { _id: fn._id },
        {
          $set: { last_executed_at: new Date() },
          $inc: {
            total_invocations: 1,
            total_errors: executionResult.status === 'success' ? 0 : 1
          }
        }
      )
    } catch (error) {
      console.error('Error creating invocation log:', error)
    }

    // Return response based on execution status
    if (executionResult.status === 'success') {
      res.json({
        success: true,
        result: executionResult.result,
        execution_time_ms,
        request_id: requestId
      })
    } else if (executionResult.status === 'timeout') {
      res.status(504).json({
        success: false,
        error: 'Function execution timeout',
        execution_time_ms,
        request_id: requestId
      })
    } else {
      res.status(500).json({
        success: false,
        error: executionResult.error || 'Function execution failed',
        execution_time_ms,
        request_id: requestId
      })
    }
  } catch (error) {
    console.error('Error handling function endpoint:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Route handlers for auto-generated endpoints
 * These need to be registered in app.ts with dynamic routing
 */
endpointRouter.all(
  '/projects/:projectId/functions/:function_id',
  async (req: any, res: Response) => {
    // Wrap with auth check only if not public
    // This is called after authMiddleware processes the request
    await handleFunctionEndpoint(req, res)
  }
)

/**
 * Export the handler function for use in dynamic routing
 */
export { handleFunctionEndpoint }

export default endpointRouter
