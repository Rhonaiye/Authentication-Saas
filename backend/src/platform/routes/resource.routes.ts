import { Router } from 'express'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '@/platform/middleware/projectMiddleware'
import {
  createResourceDefinition,
  listResourceDefinitions,
  getResourceDefinition,
  updateResourceDefinition,
  deleteResourceDefinition,
  applyResourceTemplate
} from '@/platform/controllers/resource.controller'
import { seedResource } from '@/project/controllers/seeder.controller'

const resourceRouter = Router()

/**
 * Resource Definition Management Routes
 * These routes allow project admins to create, update, list, and delete resource definitions
 */

// Create a new resource definition
// POST /api/projects/:projectId/resource-definitions
resourceRouter.post(
  '/projects/:projectId/resource-definitions',
  authMiddleware,
  requireProjectAccess,
  createResourceDefinition
)

// Apply a resource template
resourceRouter.post(
  '/projects/:projectId/resource-templates/:templateKey',
  authMiddleware,
  requireProjectAccess,
  applyResourceTemplate
)

// Seed resource data
resourceRouter.post(
  '/projects/:projectId/resources/:resourceName/seed',
  authMiddleware,
  requireProjectAccess,
  seedResource
)

// List all resource definitions for a project
// GET /api/projects/:projectId/resource-definitions
resourceRouter.get(
  '/projects/:projectId/resource-definitions',
  authMiddleware,
  requireProjectAccess,
  listResourceDefinitions
)

// Get a single resource definition
// GET /api/projects/:projectId/resource-definitions/:defId
resourceRouter.get(
  '/projects/:projectId/resource-definitions/:defId',
  authMiddleware,
  requireProjectAccess,
  getResourceDefinition
)

// Update a resource definition
// PUT /api/projects/:projectId/resource-definitions/:defId
resourceRouter.put(
  '/projects/:projectId/resource-definitions/:defId',
  authMiddleware,
  requireProjectAccess,
  updateResourceDefinition
)

// Delete a resource definition (only if no records exist)
// DELETE /api/projects/:projectId/resource-definitions/:defId
resourceRouter.delete(
  '/projects/:projectId/resource-definitions/:defId',
  authMiddleware,
  requireProjectAccess,
  deleteResourceDefinition
)

/**
 * Dynamic Resource CRUD Routes
 *
 * These routes are generated dynamically by DynamicResourceRouter
 * They are lazily registered when a project is accessed
 *
 * For each resource named "tasks", the following endpoints are created:
 * - POST   /api/projects/:projectId/resources/tasks          - Create task
 * - GET    /api/projects/:projectId/resources/tasks          - List tasks
 * - GET    /api/projects/:projectId/resources/tasks/:id      - Get single task
 * - PUT    /api/projects/:projectId/resources/tasks/:id      - Update task
 * - DELETE /api/projects/:projectId/resources/tasks/:id      - Delete task
 *
 * The dynamic routes are mounted on the app in app.ts
 */

export default resourceRouter
