import { Router } from 'express'
import {
  createSecret,
  listSecrets,
  updateSecret,
  deleteSecret
} from '../controllers/secretController'
import { authMiddleware } from '@/core/authMiddleware'
import { requirePermission } from '@/core/rbacMiddleware'

const secretRouter = Router()

/**
 * Function Secret Management Routes
 */

// Create secret
secretRouter.post(
  '/projects/:projectId/function-secrets',
  authMiddleware,
  requirePermission('settings:update'),
  createSecret
)

// List secrets
secretRouter.get(
  '/projects/:projectId/function-secrets',
  authMiddleware,
  requirePermission('settings:read'),
  listSecrets
)

// Update secret
secretRouter.put(
  '/projects/:projectId/function-secrets/:secretName',
  authMiddleware,
  requirePermission('settings:update'),
  updateSecret
)

// Delete secret
secretRouter.delete(
  '/projects/:projectId/function-secrets/:secretName',
  authMiddleware,
  requirePermission('settings:update'),
  deleteSecret
)

export default secretRouter
