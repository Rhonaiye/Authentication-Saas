import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'

/**
 * Handle chat messages for a project or specific resource.
 */

export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { resource, resourceId, content, attachments } = req.body

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const MessageModel = modelFactory.getMessageModel(connection)

        const newMessage = await MessageModel.create({
            resource: resource || 'project',
            resourceId: resourceId || null,
            sender: req.user?.userId,
            content,
            attachments: attachments || []
        })

        res.status(201).json(newMessage)
    } catch (error) {
        res.status(500).json({ error: 'Failed to send message' })
    }
}

export const getMessages = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { resource, resourceId } = req.query

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const MessageModel = modelFactory.getMessageModel(connection)

        const filter: any = {}
        if (resource) filter.resource = resource
        if (resourceId) filter.resourceId = resourceId

        const messages = await MessageModel.find(filter).sort({ createdAt: -1 }).limit(50)
        res.json(messages.reverse())
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch messages' })
    }
}
