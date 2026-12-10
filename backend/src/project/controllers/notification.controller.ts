import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'

/**
 * Handle in-app notifications for project users.
 */

export const getMyNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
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
        const NotificationModel = modelFactory.getNotificationModel(connection)

        const notifications = await NotificationModel.find({
            recipient: req.user?.userId
        }).sort({ createdAt: -1 }).limit(100)

        res.json(notifications)
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch notifications' })
    }
}

export const markAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId, notificationId } = req.params

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const NotificationModel = modelFactory.getNotificationModel(connection)

        await NotificationModel.findOneAndUpdate(
            { _id: notificationId, recipient: req.user?.userId },
            { is_read: true }
        )

        res.json({ message: 'Notification marked as read' })
    } catch (error) {
        res.status(500).json({ error: 'Failed to update notification' })
    }
}
