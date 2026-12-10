import { Router } from 'express'
import {
  createFunction,
  listFunctions,
  getFunction,
  getFunctionCode,
  updateFunction,
  deleteFunction
} from '../controllers/functionController'
import { authMiddleware } from '@/core/authMiddleware'
import { requirePermission } from '@/core/rbacMiddleware'

const functionRouter = Router()

/**
 * Edge Function Management Routes
 */

// List functions
functionRouter.get(
  '/projects/:projectId/functions',
  authMiddleware,
  requirePermission('functions:read'),
  listFunctions
)

// Create function
functionRouter.post(
  '/projects/:projectId/functions',
  authMiddleware,
  requirePermission('functions:create'),
  createFunction
)

// Get function details
functionRouter.get(
  '/projects/:projectId/functions/:functionId',
  authMiddleware,
  requirePermission('functions:read'),
  getFunction
)

// Get function code
functionRouter.get(
  '/projects/:projectId/functions/:functionId/code',
  authMiddleware,
  requirePermission('functions:read'),
  getFunctionCode
)

// Update function
functionRouter.put(
  '/projects/:projectId/functions/:functionId',
  authMiddleware,
  requirePermission('functions:update'),
  updateFunction
)

// Delete function
functionRouter.delete(
  '/projects/:projectId/functions/:functionId',
  authMiddleware,
  requirePermission('functions:delete'),
  deleteFunction
)

export default functionRouter
