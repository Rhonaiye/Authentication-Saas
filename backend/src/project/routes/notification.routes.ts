import { Router } from 'express'
import { getMyNotifications, markAsRead } from '../controllers/notification.controller'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '@/platform/middleware/projectMiddleware'

const notificationRouter = Router()

/**
 * Project Notification Routes
 */

notificationRouter.get(
    '/projects/:projectId/notifications',
    authMiddleware,
    requireProjectAccess,
    getMyNotifications
)

notificationRouter.put(
    '/projects/:projectId/notifications/:notificationId/read',
    authMiddleware,
    requireProjectAccess,
    markAsRead
)

export default notificationRouter
