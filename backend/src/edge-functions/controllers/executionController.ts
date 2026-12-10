import { Response } from 'express'
import { AuthRequest } from '@/core/authMiddleware'
import { SandboxExecutor } from '../runtime/sandboxExecutor'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import { IProject } from '@/platform/models/project'
import { v4 as uuidv4 } from 'uuid'

/**
 * Test a function execution
 */
export const testFunction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.params.projectId as string
    const functionId = req.params.functionId as string
    const { payload, secrets: customSecrets } = req.body

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    // Get models from project connection
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)
    const FunctionInvocationLog = modelFactory.getInvocationLogModel(connection)

    const fn = await EdgeFunction.findOne({
      _id: functionId,
      is_active: true
    })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    const requestId = uuidv4()

    // Execute function
    const result = await SandboxExecutor.execute({
      code: fn.code,
      functionId: fn._id.toString(),
      trigger: {
        type: 'http',
        data: payload || {},
        method: 'POST',
        path: `/test/${functionId}`
      },
      secrets: customSecrets || {},
      timeout_ms: fn.timeout_ms,
      context: {
        userId: req.user?.userId,
        projectId,
        requestId
      }
    })

    // Create invocation log
    await FunctionInvocationLog.create({
      project_id: projectId,
      function_id: fn._id,
      trigger_type: 'http',
      request_id: requestId,
      request: payload || {},
      http_method: 'POST',
      http_path: `/test/${functionId}`,
      status: result.status,
      execution_time_ms: result.execution_time_ms,
      result: result.result,
      response: result.result, // Support both fields
      error_message: result.error,
      error_stack: result.error_stack,
      logs: result.logs,
      version: fn.version
    })

    // Update function metrics
    await EdgeFunction.updateOne(
      { _id: fn._id },
      {
        $set: { last_executed_at: new Date() },
        $inc: {
          total_invocations: 1,
          total_errors: result.status === 'success' ? 0 : 1
        }
      }
    )

    res.json({
      success: result.status === 'success',
      status: result.status,
      result: result.result,
      execution_time_ms: result.execution_time_ms,
      error: result.error,
      error_stack: result.error_stack,
      logs: result.logs
    })
  } catch (error) {
    console.error('Error testing function:', error)
    res.status(500).json({ error: 'Failed to test function' })
  }
}

/**
 * Get function metrics
 */
export const getFunctionMetrics = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.params.projectId as string
    const functionId = req.params.functionId as string

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get models from project connection
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)
    const FunctionInvocationLog = modelFactory.getInvocationLogModel(connection)

    const fn = await EdgeFunction.findOne({
      _id: functionId,
      is_active: true
    })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    // Get recent logs for latencies
    const logs = await FunctionInvocationLog.find({
      function_id: functionId
    })
      .sort({ created_at: -1 })
      .limit(100)

    // Calculate aggregate metrics
    const totalInvocations = await FunctionInvocationLog.countDocuments({ function_id: functionId })
    const successCount = await FunctionInvocationLog.countDocuments({ function_id: functionId, status: 'success' })
    const errorCount = await FunctionInvocationLog.countDocuments({ function_id: functionId, status: 'error' })
    const timeoutCount = await FunctionInvocationLog.countDocuments({ function_id: functionId, status: 'timeout' })

    const executionTimes = logs
      .filter(l => l.execution_time_ms !== null && l.execution_time_ms !== undefined)
      .map(l => l.execution_time_ms)

    const avgExecutionTime = executionTimes.length > 0
      ? executionTimes.reduce((a, b: number) => a + b, 0) / executionTimes.length
      : 0

    const sortedExecutionTimes = [...executionTimes].sort((a, b: number) => a - b)
    const p50ExecutionTime = sortedExecutionTimes.length > 0
      ? sortedExecutionTimes[Math.floor(sortedExecutionTimes.length * 0.5)]
      : 0

    const p95ExecutionTime = sortedExecutionTimes.length > 0
      ? sortedExecutionTimes[Math.floor(sortedExecutionTimes.length * 0.95)]
      : 0

    const p99ExecutionTime = sortedExecutionTimes.length > 0
      ? sortedExecutionTimes[Math.floor(sortedExecutionTimes.length * 0.99)]
      : 0

    const maxExecutionTime = executionTimes.length > 0 ? Math.max(...executionTimes) : 0

    res.json({
      success: true,
      metrics: {
        total_invocations: totalInvocations,
        success_count: successCount,
        success_rate: totalInvocations > 0 ? ((successCount / totalInvocations) * 100).toFixed(2) : 0,
        error_count: errorCount,
        error_rate: totalInvocations > 0 ? ((errorCount / totalInvocations) * 100).toFixed(2) : 0,
        timeout_count: timeoutCount,
        timeout_rate: totalInvocations > 0 ? ((timeoutCount / totalInvocations) * 100).toFixed(2) : 0,
        avg_execution_time_ms: Math.round(avgExecutionTime),
        p50_execution_time_ms: Math.round(p50ExecutionTime),
        p95_execution_time_ms: Math.round(p95ExecutionTime),
        p99_execution_time_ms: Math.round(p99ExecutionTime),
        max_execution_time_ms: Math.round(maxExecutionTime),
        recent_invocations: logs.map(l => ({
          id: l._id || l.id,
          request_id: l.request_id,
          status: l.status,
          execution_time_ms: l.execution_time_ms,
          trigger_type: l.trigger_type,
          created_at: l.created_at
        }))
      }
    })
  } catch (error) {
    console.error('Error getting function metrics:', error)
    res.status(500).json({ error: 'Failed to get function metrics' })
  }
}

/**
 * Get function invocation logs
 */
export const getFunctionLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.params.projectId as string
    const functionId = req.params.functionId as string
    const { limit = 50, offset = 0, status, triggerType } = req.query

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    // Get models from project connection
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)
    const FunctionInvocationLog = modelFactory.getInvocationLogModel(connection)

    const fn = await EdgeFunction.findOne({
      _id: functionId,
      is_active: true
    })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    // Build filter
    const filter: any = {
      function_id: functionId
    }

    if (status) {
      filter.status = status
    }

    if (triggerType) {
      filter.trigger_type = triggerType
    }

    const logs = await FunctionInvocationLog.find(filter)
      .sort({ created_at: -1 })
      .limit(Math.min(parseInt(limit as string) || 50, 200))
      .skip(parseInt(offset as string) || 0)

    const total = await FunctionInvocationLog.countDocuments(filter)

    res.json({
      success: true,
      logs: logs.map((l: any) => ({
        id: l._id || l.id,
        request_id: l.request_id,
        trigger_type: l.trigger_type,
        trigger_event: l.trigger_event,
        trigger_resource: l.trigger_resource,
        status: l.status,
        execution_time_ms: l.execution_time_ms,
        error_message: l.error_message,
        created_at: l.created_at,
        // Include minimal info for the list, detail will fetch full
        logs_count: l.logs?.length || 0
      })),
      total,
      limit: Math.min(parseInt(limit as string) || 50, 200),
      offset: parseInt(offset as string) || 0
    })
  } catch (error) {
    console.error('Error getting function logs:', error)
    res.status(500).json({ error: 'Failed to get function logs' })
  }
}

/**
 * Get single invocation log details
 */
export const getInvocationLog = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.params.projectId as string
    const requestId = req.params.requestId as string

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    // Get models from project connection
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const FunctionInvocationLog = modelFactory.getInvocationLogModel(connection)

    const query: any = { request_id: requestId }

    // If it's a valid ObjectId, also check _id
    if (requestId.match(/^[0-9a-fA-F]{24}$/)) {
      query.$or = [
        { request_id: requestId },
        { _id: requestId }
      ]
      delete query.request_id
    }

    const log = await FunctionInvocationLog.findOne(query)

    if (!log) {
      res.status(404).json({ error: 'Invocation log not found' })
      return
    }

    res.json({
      success: true,
      log: {
        id: log._id || log.id,
        request_id: log.request_id,
        function_id: log.function_id,
        trigger_type: log.trigger_type,
        trigger_event: log.trigger_event,
        trigger_resource: log.trigger_resource,
        status: log.status,
        execution_time_ms: log.execution_time_ms,
        result: log.result,
        request: (log as any).request || null,
        response: (log as any).response || log.result || null,
        error_message: log.error_message,
        error_stack: (log as any).error_stack || null,
        logs: log.logs || [],
        version: log.version,
        created_at: log.created_at
      }
    })
  } catch (error) {
    console.error('Error getting invocation log:', error)
    res.status(500).json({ error: 'Failed to get invocation log' })
  }
}
