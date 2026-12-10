import { Response, NextFunction } from 'express'
import { AuthRequest } from './authMiddleware'
import { getConnectionManager } from './connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { hasPermission, DEFAULT_ROLE_PERMISSIONS } from '@/utils/rbac'

export const requireRole = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' })
      return
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' })
      return
    }

    next()
  }
}

/**
 * Middleware to check for specific permissions.
 * Checks against the user's role in the current project context.
 * 
 * @param permission - The permission string to check (e.g., 'resource:create')
 */
export const requirePermission = (permission: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user
      if (!user) {
        res.status(401).json({ error: 'Authentication required' })
        return
      }

      const projectId = req.params.projectId || req.params.id
      if (!projectId) {
        return next() // Cannot check project permission without project ID
      }

      const project = await Project.findById(projectId) as IProject | null
      if (!project) {
        res.status(404).json({ error: 'Project not found' })
        return
      }

      // ALWAYS attach project to request for use in controllers
      ; (req as any).project = project

      // 1. Platform Admin always has all permissions
      if (user.role === 'admin') {
        return next()
      }

      // 2. Project Owner always has all permissions for their own project
      if (project.owner.toString() === user.userId) {
        return next()
      }

      // 3. Connect to project DB and check custom role permissions
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(projectId as string, project)
      const modelFactory = getModelFactory()
      const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)

      // Map 'user' to 'editor' for default project-level permissions if not overridden
      const effectiveRole = user.role === 'user' ? 'editor' : user.role

      const roleDoc = await ProjectRoleModel.findOne({ name: effectiveRole })

      if (!roleDoc) {
        // Fallback: core roles (viewer, editor, etc.)
        const perms = DEFAULT_ROLE_PERMISSIONS[effectiveRole] || []
        if (!hasPermission(perms, permission)) {
          res.status(403).json({
            error: `Permission denied: ${permission}`,
            debug: { userId: user.userId, role: user.role, effectiveRole, usedFallback: true }
          })
          return
        }
        return next()
      }

      // 4. Check custom permissions
      if (!hasPermission(roleDoc.permissions, permission)) {
        res.status(403).json({
          error: `Permission denied: ${permission}`,
          debug: { userId: user.userId, role: effectiveRole, customRole: roleDoc.name }
        })
        return
      }

      next()
    } catch (error) {
      console.error('RBAC error:', error)
      res.status(500).json({ error: 'RBAC system error' })
    }
  }
}
