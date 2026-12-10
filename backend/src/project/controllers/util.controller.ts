import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'

/**
 * Endpoint to export project configuration and resource models as JSON.
 * Helps with Item 8: Code & Config Export.
 */
export const exportProjectConfig = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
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
        const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

        const resourceDefs = await resourceDefModel.find({ is_active: true })
        const rolesModel = modelFactory.getProjectRoleModel(connection)
        const roles = await rolesModel.find()

        const exportData = {
            project: {
                id: project._id,
                name: project.name,
                domain: project.settings?.customDomain
            },
            resources: resourceDefs,
            roles: roles,
            timestamp: new Date().toISOString()
        }

        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Content-Disposition', `attachment; filename=cloudspak-project-${projectId}.json`)
        res.json(exportData)
    } catch (error) {
        console.error('Export error:', error)
        res.status(500).json({ error: 'Failed to export project configuration' })
    }
}
