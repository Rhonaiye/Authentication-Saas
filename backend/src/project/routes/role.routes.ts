import { Router } from 'express'
import {
    createRole,
    listRoles,
    updateRole,
    deleteRole
} from '../controllers/role.controller'
import { dualAuthMiddleware } from '@/project/middleware/projectAuthMiddleware'
import { requirePermission } from '@/core/rbacMiddleware'

const roleRouter = Router()

/**
 * Custom Role management routes (require project access and specific permissions)
 */

roleRouter.post(
    '/projects/:projectId/roles',
    dualAuthMiddleware,
    requirePermission('roles:create'),
    createRole
)

roleRouter.get(
    '/projects/:projectId/roles',
    dualAuthMiddleware,
    requirePermission('roles:read'),
    listRoles
)

roleRouter.put(
    '/projects/:projectId/roles/:roleId',
    dualAuthMiddleware,
    requirePermission('roles:update'),
    updateRole
)

roleRouter.delete(
    '/projects/:projectId/roles/:roleId',
    dualAuthMiddleware,
    requirePermission('roles:delete'),
    deleteRole
)

export default roleRouter
