import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { logProjectAction } from '@/utils/auditService'
import crypto from 'crypto'

/**
 * Handle webhook CRUD for a project.
 */

export const createWebhook = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { name, url, events, resource, secret, headers, retry } = req.body

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const generatedSecret = secret || crypto.randomBytes(32).toString('hex')

        const newWebhook = await WebhookModel.create({
            name, url, events, resource,
            secret: generatedSecret,
            headers: headers || {},
            retry: retry || { enabled: true, maxAttempts: 5, backoffMs: 1000 }
        })

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'create_webhook',
            resource: 'Webhook',
            resourceId: newWebhook._id as string,
            details: { name, url, events },
            ip: req.ip
        })

        res.status(201).json({
            message: 'Webhook created successfully',
            webhook: newWebhook,
            secret: generatedSecret
        })
    } catch (error) {
        res.status(500).json({ error: 'Failed to create webhook' })
    }
}

export const listWebhooks = async (req: AuthRequest, res: Response): Promise<void> => {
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
        const WebhookModel = modelFactory.getWebhookModel(connection)

        const webhooks = await WebhookModel.find()
        res.json(webhooks)
    } catch (error) {
        res.status(500).json({ error: 'Failed to list webhooks' })
    }
}

export const updateWebhook = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId, webhookId } = req.params
        const { name, url, events, resource, secret, is_active } = req.body

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const updatedWebhook = await WebhookModel.findByIdAndUpdate(
            webhookId,
            { name, url, events, resource, secret, is_active },
            { new: true }
        )

        if (!updatedWebhook) {
            res.status(404).json({ error: 'Webhook not found' })
            return
        }

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'update_webhook',
            resource: 'Webhook',
            resourceId: webhookId as string,
            details: { name, url, events, is_active },
            ip: req.ip
        })

        res.json(updatedWebhook)
    } catch (error) {
        res.status(500).json({ error: 'Failed to update webhook' })
    }
}

export const deleteWebhook = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { projectId, webhookId } = req.params

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const webhookToDelete = await WebhookModel.findById(webhookId)
        if (!webhookToDelete) {
            res.status(404).json({ error: 'Webhook not found' })
            return
        }

        await WebhookModel.findByIdAndDelete(webhookId)

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'delete_webhook',
            resource: 'Webhook',
            resourceId: webhookId as string,
            details: { name: webhookToDelete.name },
            ip: req.ip
        })

        res.json({ message: 'Webhook deleted successfully' })
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete webhook' })
    }
}
