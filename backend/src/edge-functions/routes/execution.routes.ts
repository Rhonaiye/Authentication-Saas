import { Router } from 'express'
import {
  testFunction,
  getFunctionMetrics,
  getFunctionLogs,
  getInvocationLog
} from '../controllers/executionController'
import { authMiddleware } from '@/core/authMiddleware'
import { requirePermission } from '@/core/rbacMiddleware'

const executionRouter = Router()

/**
 * Function Execution & Monitoring Routes
 */

// Test execute a function
executionRouter.post(
  '/projects/:projectId/functions/:functionId/test',
  authMiddleware,
  requirePermission('functions:execute'),
  testFunction
)

// Get function metrics
executionRouter.get(
  '/projects/:projectId/functions/:functionId/metrics',
  authMiddleware,
  requirePermission('functions:read'),
  getFunctionMetrics
)

// Get function invocation logs
executionRouter.get(
  '/projects/:projectId/functions/:functionId/logs',
  authMiddleware,
  requirePermission('functions:read'),
  getFunctionLogs
)

// Get single invocation log
executionRouter.get(
  '/projects/:projectId/invocations/:requestId',
  authMiddleware,
  requirePermission('functions:read'),
  getInvocationLog
)

export default executionRouter
