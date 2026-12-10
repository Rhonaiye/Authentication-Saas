import { Response } from 'express'
import { AuthRequest } from '@/core/authMiddleware'
import { SandboxExecutor } from '../runtime/sandboxExecutor'
import { EnvironmentInjector } from '../runtime/environmentInjector'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import { IProject } from '@/platform/models/project'
import { v4 as uuidv4 } from 'uuid'

/**
 * Create a new edge function
 */
export const createFunction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params
    const { name, code, triggers, require_secrets, description, label, timeout_ms, memory_mb } = req.body

    // Validate required fields
    if (!name || !code) {
      res.status(400).json({ error: 'name and code are required' })
      return
    }

    // Validate function name format
    if (!/^[a-z0-9_-]+$/.test(name)) {
      res.status(400).json({ error: 'Function name must contain only lowercase letters, numbers, hyphens, and underscores' })
      return
    }

    // Validate code for dangerous patterns
    const validationError = SandboxExecutor.validateCode(code)
    if (validationError) {
      res.status(400).json({ error: `Code validation failed: ${validationError}` })
      return
    }

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get EdgeFunction model
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    // Check if function with this name already exists
    const existing = await EdgeFunction.findOne({ name })
    if (existing) {
      res.status(409).json({ error: 'Function with this name already exists' })
      return
    }

    // Create function
    const functionId = uuidv4()
    const webhookSecret = uuidv4()
    const protocol = req.protocol || 'http'
    const host = req.get('host') || 'localhost:3000'
    const endpointUrl = `${protocol}://${host}/api/projects/${projectId}/functions/${functionId}`

    const newFunction = new EdgeFunction({
      name,
      code,
      label: label || name,
      description: description || '',
      triggers: triggers || {
        http: { enabled: false, method: 'POST', public: false },
        webhooks: { enabled: false, events: [], resources: [] },
        cron: { enabled: false, timezone: 'UTC' },
        auth: { enabled: false, events: [] }
      },
      require_secrets: require_secrets || [],
      timeout_ms: timeout_ms || 30000,
      memory_mb: memory_mb || 128,
      function_id: functionId,
      endpoint_url: endpointUrl,
      webhook_secret: webhookSecret
    })

    const saved = await newFunction.save()

    res.status(201).json({
      success: true,
      function: {
        id: saved._id,
        function_id: saved.function_id,
        name: saved.name,
        label: saved.label,
        endpoint_url: saved.endpoint_url,
        created_at: saved.created_at,
        version: saved.version
      }
    })
  } catch (error) {
    console.error('Error creating function:', error)
    res.status(500).json({ error: 'Failed to create function' })
  }
}

/**
 * List functions for a project
 */
export const listFunctions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params
    const { limit = 20, offset = 0 } = req.query

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get EdgeFunction model
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    const functions = await EdgeFunction.find({ is_active: true })
      .select('-code') // Exclude code for list view
      .limit(Math.min(parseInt(limit as string) || 20, 100))
      .skip(parseInt(offset as string) || 0)
      .sort({ created_at: -1 })

    const total = await EdgeFunction.countDocuments({ is_active: true })

    const protocol = req.protocol || 'http'
    const host = req.get('host') || 'localhost:3000'

    res.json({
      success: true,
      functions: functions.map(fn => ({
        id: fn._id,
        function_id: fn.function_id,
        name: fn.name,
        label: fn.label,
        description: fn.description,
        endpoint_url: `${protocol}://${host}/api/projects/${projectId}/functions/${fn.function_id}`,
        triggers: fn.triggers,
        timeout_ms: fn.timeout_ms,
        total_invocations: fn.total_invocations,
        total_errors: fn.total_errors,
        avg_execution_time_ms: fn.avg_execution_time_ms,
        last_executed_at: fn.last_executed_at,
        created_at: fn.created_at,
        updated_at: fn.updated_at,
        version: fn.version
      })),
      total
    })
  } catch (error) {
    console.error('Error listing functions:', error)
    res.status(500).json({ error: 'Failed to list functions' })
  }
}

/**
 * Get internal function details
 */
export const getFunction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, functionId } = req.params

    // Get project and connection
    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get EdgeFunction model
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    const fn = await EdgeFunction.findOne({ _id: functionId, is_active: true })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    const protocol = req.protocol || 'http'
    const host = req.get('host') || 'localhost:3000'

    res.json({
      success: true,
      function: {
        id: fn._id,
        function_id: fn.function_id,
        name: fn.name,
        label: fn.label,
        description: fn.description,
        endpoint_url: `${protocol}://${host}/api/projects/${projectId}/functions/${fn.function_id}`,
        triggers: fn.triggers,
        timeout_ms: fn.timeout_ms,
        memory_mb: fn.memory_mb,
        language: fn.language,
        environment: fn.environment,
        require_secrets: fn.require_secrets,
        total_invocations: fn.total_invocations,
        total_errors: fn.total_errors,
        avg_execution_time_ms: fn.avg_execution_time_ms,
        last_executed_at: fn.last_executed_at,
        created_at: fn.created_at,
        version: fn.version
      }
    })
  } catch (error) {
    console.error('Error getting function:', error)
    res.status(500).json({ error: 'Failed to get function' })
  }
}

/**
 * Get function code
 */
export const getFunctionCode = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, functionId } = req.params

    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    const fn = await EdgeFunction.findOne({ _id: functionId, is_active: true }).select('code')

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    res.json({
      success: true,
      code: fn.code
    })
  } catch (error) {
    console.error('Error getting function code:', error)
    res.status(500).json({ error: 'Failed to get function code' })
  }
}

/**
 * Update an existing function
 */
export const updateFunction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, functionId } = req.params
    const { code, triggers, require_secrets, description, label, timeout_ms, memory_mb, is_active } = req.body

    // Validate code if provided
    if (code) {
      const validationError = SandboxExecutor.validateCode(code)
      if (validationError) {
        res.status(400).json({ error: `Code validation failed: ${validationError}` })
        return
      }
    }

    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    const fn = await EdgeFunction.findOne({ _id: functionId })

    if (!fn) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    // Update fields
    if (code) fn.code = code
    if (triggers) fn.triggers = triggers
    if (require_secrets) fn.require_secrets = require_secrets
    if (description !== undefined) fn.description = description
    if (label) fn.label = label
    if (timeout_ms) fn.timeout_ms = timeout_ms
    if (memory_mb) fn.memory_mb = memory_mb
    if (is_active !== undefined) fn.is_active = is_active

    // Increment version if code changed
    if (code) {
      fn.version += 1
    }

    const saved = await fn.save()

    res.json({
      success: true,
      function: {
        id: saved._id,
        function_id: saved.function_id,
        name: saved.name,
        label: saved.label,
        updated_at: saved.updated_at,
        version: saved.version
      }
    })
  } catch (error) {
    console.error('Error updating function:', error)
    res.status(500).json({ error: 'Failed to update function' })
  }
}

/**
 * Delete a function
 */
export const deleteFunction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, functionId } = req.params

    const project = (req as any).project as IProject
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EdgeFunction = modelFactory.getEdgeFunctionModel(connection)

    const result = await EdgeFunction.deleteOne({ _id: functionId })

    if (result.deletedCount === 0) {
      res.status(404).json({ error: 'Function not found' })
      return
    }

    res.json({
      success: true,
      message: 'Function deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting function:', error)
    res.status(500).json({ error: 'Failed to delete function' })
  }
}
