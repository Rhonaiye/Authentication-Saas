import { Router } from 'express'
import {
  createApiKey,
  listUserApiKeys,
  deleteApiKey
} from '../controllers/apiKey.controller'
import { authMiddleware } from '@/core/authMiddleware'

const apiKeyRouter = Router()

// All API key routes require authentication
// DEPRECATED: Use project-specific rotation instead
// apiKeyRouter.post('/api-keys', authMiddleware, createApiKey)
apiKeyRouter.get('/api-keys', authMiddleware, listUserApiKeys)
apiKeyRouter.delete('/api-keys/:keyId', authMiddleware, deleteApiKey)

export default apiKeyRouter
