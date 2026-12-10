import { Router } from 'express'
import { sendMessage, getMessages } from '../controllers/chat.controller'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '@/platform/middleware/projectMiddleware'

const chatRouter = Router()

/**
 * Project Chat & Discussion Routes
 */

chatRouter.post(
    '/projects/:projectId/messages',
    authMiddleware,
    requireProjectAccess,
    sendMessage
)

chatRouter.get(
    '/projects/:projectId/messages',
    authMiddleware,
    requireProjectAccess,
    getMessages
)

export default chatRouter
