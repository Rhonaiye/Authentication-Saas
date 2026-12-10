import { Router } from 'express'
import {
    createWebhook,
    listWebhooks,
    updateWebhook,
    deleteWebhook
} from '../controllers/webhook.controller'
import { authMiddleware } from '@/core/authMiddleware'
import { requirePermission } from '@/core/rbacMiddleware'

const webhookRouter = Router()

/**
 * Project Webhook Management Routes
 */

webhookRouter.post(
    '/projects/:projectId/webhooks',
    authMiddleware,
    requirePermission('settings:update'),
    createWebhook
)

webhookRouter.get(
    '/projects/:projectId/webhooks',
    authMiddleware,
    requirePermission('settings:read'),
    listWebhooks
)

webhookRouter.put(
    '/projects/:projectId/webhooks/:webhookId',
    authMiddleware,
    requirePermission('settings:update'),
    updateWebhook
)

webhookRouter.delete(
    '/projects/:projectId/webhooks/:webhookId',
    authMiddleware,
    requirePermission('settings:update'),
    deleteWebhook
)

export default webhookRouter
