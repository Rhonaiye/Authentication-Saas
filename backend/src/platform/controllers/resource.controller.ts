import { Response } from 'express'
import { AuthRequest } from '@/core/authMiddleware'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { validateFieldDefinition } from '@/crud-generator/schema-builder'
import { RESOURCE_TEMPLATES } from '@/core/templates'
import { DATA_LIBRARY } from '@/core/dataLibrary'

/**
 * Create a new resource definition
 * POST /api/projects/:projectId/resource-definitions
 */
export const createResourceDefinition = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId } = req.params
    const { name, displayName, description, fields, permissions } = req.body

    // Validation
    if (!name || !displayName || !fields || !Array.isArray(fields)) {
      res.status(400).json({
        error: 'Missing required fields: name, displayName, fields'
      })
      return
    }

    const slug = name.toLowerCase().replace(/\s+/g, '_')
    // Restriction removed to allow unifying with ProjectUser model

    // Validate field definitions
    for (const field of fields) {
      const validation = validateFieldDefinition(field)
      if (!validation.valid) {
        res.status(400).json({
          error: 'Invalid field definition',
          details: validation.errors
        })
        return
      }
    }

    // Get project to determine database connection
    const project = await Project.findById(projectId) as IProject | null

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project database connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ModelFactory and ResourceDefinition model
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Create resource definition
    const resourceDef = new resourceDefModel({
      name: name.toLowerCase().replace(/\s+/g, '_'), // slug format
      displayName,
      description: description || null,
      fields,
      permissions: permissions || {
        canCreate: ['admin', 'member'],
        canRead: ['admin', 'member', 'viewer'],
        canUpdate: ['admin', 'member'],
        canDelete: ['admin']
      },
      owner: req.user?.userId,
      is_active: true
    })

    await resourceDef.save()

    // Pre-register the dynamic model so CRUD endpoints work immediately
    modelFactory.getOrCreateDynamicModel(connection, resourceDef)

    res.status(201).json({
      data: resourceDef
    })
  } catch (error) {
    console.error('Error creating resource definition:', error)
    res.status(500).json({ error: 'Failed to create resource definition' })
  }
}

/**
 * List all resource definitions for a project
 * GET /api/projects/:projectId/resource-definitions
 */
export const listResourceDefinitions = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId } = req.params

    // Get project to determine database connection
    const project = await Project.findById(projectId) as IProject | null

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project database connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ResourceDefinition model
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Fetch all active resource definitions
    const definitions = await resourceDefModel.find({ is_active: true }).exec()

    res.json({
      data: definitions
    })
  } catch (error) {
    console.error('Error listing resource definitions:', error)
    res.status(500).json({ error: 'Failed to list resource definitions' })
  }
}

/**
 * Get a single resource definition
 * GET /api/projects/:projectId/resource-definitions/:defId
 */
export const getResourceDefinition = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId, defId } = req.params

    // Get project to determine database connection
    const project = await Project.findById(projectId) as IProject | null

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project database connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ResourceDefinition model
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Fetch resource definition
    const definition = await resourceDefModel.findById(defId).exec()

    if (!definition) {
      res.status(404).json({ error: 'Resource definition not found' })
      return
    }

    res.json({
      data: definition
    })
  } catch (error) {
    console.error('Error getting resource definition:', error)
    res.status(500).json({ error: 'Failed to get resource definition' })
  }
}

/**
 * Update a resource definition
 * PUT /api/projects/:projectId/resource-definitions/:defId
 */
export const updateResourceDefinition = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId, defId } = req.params
    const { displayName, description, fields, permissions } = req.body

    // Get project to determine database connection
    const project = await Project.findById(projectId) as IProject | null

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project database connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ResourceDefinition model
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Find resource definition
    const definition = await resourceDefModel.findById(defId)

    if (!definition) {
      res.status(404).json({ error: 'Resource definition not found' })
      return
    }

    // Validate field definitions if provided
    if (fields && Array.isArray(fields)) {
      for (const field of fields) {
        const validation = validateFieldDefinition(field)
        if (!validation.valid) {
          res.status(400).json({
            error: 'Invalid field definition',
            details: validation.errors
          })
          return
        }
      }
    }

    // Update definition
    if (displayName) definition.displayName = displayName
    if (description) definition.description = description
    if (fields) definition.fields = fields
    if (permissions) definition.permissions = permissions

    await definition.save()

    res.json({
      data: definition
    })
  } catch (error) {
    console.error('Error updating resource definition:', error)
    res.status(500).json({ error: 'Failed to update resource definition' })
  }
}

/**
 * Delete a resource definition
 * DELETE /api/projects/:projectId/resource-definitions/:defId
 *
 * Only allows deletion if no records exist for this resource
 */
export const deleteResourceDefinition = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId, defId } = req.params

    // Get project to determine database connection
    const project = await Project.findById(projectId) as IProject | null

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project database connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ResourceDefinition model
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Find resource definition
    const definition = await resourceDefModel.findById(defId)

    if (!definition) {
      res.status(404).json({ error: 'Resource definition not found' })
      return
    }

    // Allowing deletion of users resource if user really wants to (it won't delete the table just the def)

    // Check if any records exist for this resource
    const resourceModel = modelFactory.getDynamicModel(
      connection,
      definition.name
    )

    if (resourceModel) {
      const recordCount = await resourceModel.countDocuments()

      if (recordCount > 0) {
        res.status(400).json({
          error: 'Cannot delete resource definition with existing records',
          recordCount
        })
        return
      }
    }

    // Delete the resource definition
    await resourceDefModel.findByIdAndDelete(defId)

    // Log to audit log if available
    const auditLogModel = modelFactory.getAuditLogModel(connection)
    await auditLogModel.create({
      actor: req.user?.userId || 'unknown',
      action: 'delete',
      resource: 'ResourceDefinition',
      resourceId: defId,
      changes: { deleted: true, resourceName: definition.name },
      ip: req.ip,
      timestamp: new Date()
    })

    res.json({
      message: 'Resource definition deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting resource definition:', error)
    res.status(500).json({ error: 'Failed to delete resource definition' })
  }
}

/**
 * Apply a pre-built resource template
 * POST /api/projects/:projectId/resource-templates/:templateKey
 */
export const applyResourceTemplate = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId, templateKey } = req.params
    const template = (RESOURCE_TEMPLATES as any)[templateKey as string]

    if (!template) {
      res.status(404).json({ error: `Template "${templateKey}" not found` })
      return
    }

    // Restriction removed

    const project = await Project.findById(projectId) as IProject | null
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)
    const modelFactory = getModelFactory()
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

    // Check if resource already exists
    const existing = await resourceDefModel.findOne({ name: template.name })
    if (existing) {
      res.status(400).json({ error: `Resource "${template.name}" already exists in this project` })
      return
    }

    const resourceDef = new resourceDefModel({
      ...template,
      owner: req.user?.userId,
      is_active: true,
      permissions: {
        canCreate: ['admin', 'member'],
        canRead: ['admin', 'member', 'viewer'],
        canUpdate: ['admin', 'member'],
        canDelete: ['admin']
      }
    })

    await resourceDef.save()
    const model = modelFactory.getOrCreateDynamicModel(connection, resourceDef)

    // Seed data if template has hasSeedData: true
    if ((template as any).hasSeedData) {
      const seedData = (DATA_LIBRARY as any)[templateKey]
      if (seedData && Array.isArray(seedData)) {
        try {
          // Use insertMany for bulk seeding
          await model.insertMany(seedData)

          // Log to audit log
          const auditLogModel = modelFactory.getAuditLogModel(connection)
          await auditLogModel.create({
            actor: req.user?.userId || 'system',
            action: 'create',
            resource: resourceDef.name,
            details: { seeded: true, count: seedData.length },
            ip: req.ip,
            timestamp: new Date()
          })
        } catch (seedError) {
          console.error(`Failed to seed data for ${templateKey}:`, seedError)
          // We don't fail the whole request if seeding fails, 
          // but we should probably inform the user or log it.
        }
      }
    }

    res.status(201).json({
      message: `Template "${templateKey}" applied successfully`,
      data: resourceDef
    })
  } catch (error) {
    console.error('Error applying resource template:', error)
    res.status(500).json({ error: 'Failed to apply resource template' })
  }
}
