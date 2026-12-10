import { Router } from 'express'
import mongoose from 'mongoose'
import { IResourceDefinition } from './schema-builder'
import { createGenericCrudController } from './resource-controller'
import { ModelFactory } from '@/project/models/modelFactory'

/**
 * Dynamic Resource Router
 * Handles lazy route generation for dynamically defined resources
 * Routes are generated on-demand and cached in memory
 */
export class DynamicResourceRouter {
  private registeredRoutes: Map<string, Router> = new Map()
  private resourceDefinitions: Map<string, IResourceDefinition> = new Map()
  private modelFactory: ModelFactory

  constructor(modelFactory: ModelFactory) {
    this.modelFactory = modelFactory
  }

  /**
   * Register a single resource and generate its CRUD routes
   */
  registerResource(
    connection: mongoose.Connection,
    resourceDef: IResourceDefinition
  ): void {
    const routeKey = `${resourceDef.name}-routes`

    // Skip if already registered
    if (this.registeredRoutes.has(routeKey)) {
      return
    }

    // Store resource definition
    this.resourceDefinitions.set(resourceDef.name, resourceDef)

    // Get or create the dynamic model
    const model = this.modelFactory.getOrCreateDynamicModel(
      connection,
      resourceDef
    )

    // Get AuditLog model for logging
    const auditLogModel = this.modelFactory.getAuditLogModel(connection)

    // Get Webhook model
    const webhookModel = this.modelFactory.getWebhookModel(connection)

    // Create CRUD controller
    const controller = createGenericCrudController(
      resourceDef.name,
      model,
      resourceDef,
      auditLogModel,
      webhookModel
    )

    // Create router for this resource
    const router = Router()

    // Dynamic routes:
    // POST /resources/:resourceName - Create record
    // GET /resources/:resourceName - List records
    // GET /resources/:resourceName/:id - Get single record
    // PUT /resources/:resourceName/:id - Update record
    // DELETE /resources/:resourceName/:id - Delete record

    // These routes will be mounted at /api/projects/:projectId/resources
    // So the final routes will be:
    // POST /api/projects/:projectId/resources/:resourceName
    // GET /api/projects/:projectId/resources/:resourceName
    // etc.

    router.post(`/:resourceName(${resourceDef.name})`, controller.createRecord)
    router.get(`/:resourceName(${resourceDef.name})`, controller.listRecords)
    router.get(`/:resourceName(${resourceDef.name})/:id`, controller.getRecord)
    router.put(
      `/:resourceName(${resourceDef.name})/:id`,
      controller.updateRecord
    )
    router.delete(
      `/:resourceName(${resourceDef.name})/:id`,
      controller.deleteRecord
    )

    // Cache the router
    this.registeredRoutes.set(routeKey, router)

    console.log(`✓ Registered routes for resource: ${resourceDef.name}`)
  }

  /**
   * Get the combined router for all registered resources
   * This router includes all CRUD endpoints for all resources
   */
  getRouter(): Router {
    const mainRouter = Router()

    // Add all registered routes to the main router
    this.registeredRoutes.forEach((router) => {
      mainRouter.use('/', router)
    })

    // If no resources are registered, return empty router
    if (this.registeredRoutes.size === 0) {
      console.warn('No resources registered for dynamic router')
    }

    return mainRouter
  }

  /**
   * Register multiple resources at once
   */
  registerResources(
    connection: mongoose.Connection,
    resourceDefinitions: IResourceDefinition[]
  ): void {
    resourceDefinitions.forEach((resourceDef) => {
      this.registerResource(connection, resourceDef)
    })
  }

  /**
   * Reload resources from database
   * Useful when resource definitions are created/updated
   */
  async reloadResources(
    connection: mongoose.Connection
  ): Promise<void> {
    try {
      const resourceDefModel = this.modelFactory.getResourceDefinitionModel(
        connection
      )

      // Fetch all active resource definitions
      const definitions = await resourceDefModel
        .find({ is_active: true })
        .exec()

      // Register each resource (will skip if already registered)
      definitions.forEach((def) => {
        this.registerResource(connection, def)
      })

      console.log(
        `✓ Reloaded ${definitions.length} active resource definitions`
      )
    } catch (error) {
      console.error('Error reloading resources:', error)
      throw error
    }
  }

  /**
   * Get a specific resource definition
   */
  getResourceDefinition(resourceName: string): IResourceDefinition | undefined {
    return this.resourceDefinitions.get(resourceName)
  }

  /**
   * Get all registered resource definitions
   */
  getAllResourceDefinitions(): IResourceDefinition[] {
    return Array.from(this.resourceDefinitions.values())
  }

  /**
   * Check if a resource is registered
   */
  hasResource(resourceName: string): boolean {
    return this.resourceDefinitions.has(resourceName)
  }

  /**
   * Clear all routes and definitions
   * Useful for testing or reset scenarios
   */
  clear(): void {
    this.registeredRoutes.clear()
    this.resourceDefinitions.clear()
    console.log('Cleared all dynamic routes')
  }
}

/**
 * Factory function to create a DynamicResourceRouter instance
 */
export const createDynamicResourceRouter = (
  modelFactory: ModelFactory
): DynamicResourceRouter => {
  return new DynamicResourceRouter(modelFactory)
}
