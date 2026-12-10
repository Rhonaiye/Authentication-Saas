import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { logProjectAction } from '@/utils/auditService'

/**
 * Handle role CRUD for a project.
 */

export const createRole = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { name, description, permissions } = req.body

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const newRole = await ProjectRoleModel.create({ name, description, permissions })

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'create_role',
            resource: 'ProjectRole',
            resourceId: newRole._id,
            details: { name, permissions },
            ip: req.ip
        })

        res.status(201).json(newRole)
    } catch (error) {
        res.status(500).json({ error: 'Failed to create role' })
    }
}

export const listRoles = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)

        const roles = await ProjectRoleModel.find()
        res.json(roles)
    } catch (error) {
        res.status(500).json({ error: 'Failed to list roles' })
    }
}

export const updateRole = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId, roleId } = req.params
        const { name, description, permissions } = req.body

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const updatedRole = await ProjectRoleModel.findByIdAndUpdate(
            roleId,
            { name, description, permissions },
            { new: true }
        )

        if (!updatedRole) {
            res.status(404).json({ error: 'Role not found' })
            return
        }

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'update_role',
            resource: 'ProjectRole',
            resourceId: roleId as string,
            details: { name, permissions },
            ip: req.ip
        })

        res.json(updatedRole)
    } catch (error) {
        res.status(500).json({ error: 'Failed to update role' })
    }
}

export const deleteRole = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId, roleId } = req.params

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const roleToDelete = await ProjectRoleModel.findById(roleId)
        if (!roleToDelete) {
            res.status(404).json({ error: 'Role not found' })
            return
        }

        await ProjectRoleModel.findByIdAndDelete(roleId)

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'delete_role',
            resource: 'ProjectRole',
            resourceId: roleId as string,
            details: { name: roleToDelete.name },
            ip: req.ip
        })

        res.json({ message: 'Role deleted successfully' })
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete role' })
    }
}
