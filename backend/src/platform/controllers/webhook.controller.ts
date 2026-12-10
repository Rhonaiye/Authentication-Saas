import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { logPlatformAction } from '@/utils/auditService'
import crypto from 'crypto'

export const listWebhooks = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params
        const project = await Project.findById(id) as IProject | null
        if (!project) { res.status(404).json({ error: 'Project not found' }); return }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(id, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)

        const webhooks = await WebhookModel.find().select('-secret')
        res.json({ webhooks })
    } catch (error) {
        console.error('List webhooks error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

export const createWebhook = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params
        const { name, url, events, resource } = req.body

        if (!name || !url) {
            res.status(400).json({ error: 'Name and URL are required' })
            return
        }

        const project = await Project.findById(id) as IProject | null
        if (!project) { res.status(404).json({ error: 'Project not found' }); return }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(id, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)

        const secret = crypto.randomBytes(32).toString('hex')

        const newWebhook = await WebhookModel.create({
            name,
            url,
            events: events || ['all'],
            resource: resource || 'all',
            secret,
            is_active: true
        })

        res.status(201).json({
            message: 'Webhook created successfully',
            webhook: newWebhook,
            secret // Only send secret once on creation
        })
    } catch (error) {
        console.error('Create webhook error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

export const updateWebhook = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id, webhookId } = req.params
        const { name, url, events, resource, is_active } = req.body

        const project = await Project.findById(id) as IProject | null
        if (!project) { res.status(404).json({ error: 'Project not found' }); return }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(id, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)

        const webhook = await WebhookModel.findById(webhookId)
        if (!webhook) { res.status(404).json({ error: 'Webhook not found' }); return }

        if (name) webhook.name = name
        if (url) webhook.url = url
        if (events) webhook.events = events
        if (resource) webhook.resource = resource
        if (is_active !== undefined) webhook.is_active = is_active

        await webhook.save()

        res.json({
            message: 'Webhook updated successfully', webhook: {
                ...webhook.toObject(),
                secret: undefined
            }
        })
    } catch (error) {
        console.error('Update webhook error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

export const deleteWebhook = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id, webhookId } = req.params

        const project = await Project.findById(id) as IProject | null
        if (!project) { res.status(404).json({ error: 'Project not found' }); return }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(id, project)
        const modelFactory = getModelFactory()
        const WebhookModel = modelFactory.getWebhookModel(connection)

        await WebhookModel.findByIdAndDelete(webhookId)

        res.json({ message: 'Webhook deleted successfully' })
    } catch (error) {
        console.error('Delete webhook error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}
