import { Router } from 'express'
import {
  createProject,
  getProject,
  updateProject,
  deleteProject,
  listProjects,
  getProjectStats,
  inviteProjectMember,
  listProjectMembers,
  updateProjectMember,
  removeProjectMember,
  getProjectAnalytics,
  getGlobalAnalytics,
  deleteProjectAppUser,
  createProjectAppUser,
  listProjectAppUsers,
  getProjectAuditLogs,
  updateProjectAppUser,
  rotateProjectApiKey,
  rotateProjectJwtSecret,
  getProjectRealtimeMetrics,
  getApiRequestDetail,
  getAuditLogDetail
} from '../controllers/project.controller'
import {
  configureOAuthProvider,
  getOAuthProviderConfig
} from '../../project/controllers/oauthController'
import {
  listWebhooks,
  createWebhook,
  updateWebhook,
  deleteWebhook
} from '../controllers/webhook.controller'
import {
  sendMessage,
  getMessages
} from '../../project/controllers/chat.controller'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '../middleware/projectMiddleware'
import { checkPlanLimit } from '@/core/planEnforcement'
import { analyticsMiddleware } from '@/core/analyticsMiddleware'

const projectRouter = Router()

// Project CRUD routes (all require authentication)
projectRouter.post('/projects', authMiddleware, checkPlanLimit('max_projects'), createProject)
projectRouter.get('/projects', authMiddleware, listProjects)
projectRouter.get('/projects/:id', authMiddleware, getProject)
projectRouter.put('/projects/:id', authMiddleware, requireProjectAccess, updateProject)
projectRouter.delete('/projects/:id', authMiddleware, requireProjectAccess, deleteProject)
projectRouter.get('/projects/stats/global', authMiddleware, getGlobalAnalytics)
projectRouter.get('/projects/:id/stats', authMiddleware, requireProjectAccess, getProjectStats)
projectRouter.get('/projects/:id/analytics', authMiddleware, requireProjectAccess, getProjectAnalytics)
projectRouter.get('/projects/:id/analytics/:logId', authMiddleware, requireProjectAccess, getApiRequestDetail)
projectRouter.get('/projects/:id/logs', authMiddleware, requireProjectAccess, getProjectAuditLogs)
projectRouter.get('/projects/:id/logs/:logId', authMiddleware, requireProjectAccess, getAuditLogDetail)
projectRouter.post('/projects/:id/api-key/rotate', authMiddleware, requireProjectAccess, rotateProjectApiKey)
projectRouter.post('/projects/:id/jwt-secret/rotate', authMiddleware, requireProjectAccess, rotateProjectJwtSecret)
projectRouter.get('/projects/:id/realtime/metrics', authMiddleware, requireProjectAccess, getProjectRealtimeMetrics)

// Presence API
import presenceRouter from '../../realtime/presence/presenceRoutes'
projectRouter.use('/projects/:id/realtime/presence', authMiddleware, requireProjectAccess, presenceRouter)

// Project member management routes (Collaborators)
projectRouter.post('/projects/:id/members', authMiddleware, requireProjectAccess, inviteProjectMember)
projectRouter.get('/projects/:id/members', authMiddleware, requireProjectAccess, listProjectMembers)
projectRouter.put('/projects/:id/members/:memberId', authMiddleware, requireProjectAccess, updateProjectMember)
projectRouter.delete('/projects/:id/members/:memberId', authMiddleware, requireProjectAccess, removeProjectMember)

// Project App User management (End Users)
projectRouter.get('/projects/:id/app-users', authMiddleware, requireProjectAccess, listProjectAppUsers)
projectRouter.post('/projects/:id/app-users', authMiddleware, requireProjectAccess, createProjectAppUser)
projectRouter.put('/projects/:id/app-users/:userId', authMiddleware, requireProjectAccess, updateProjectAppUser)
projectRouter.delete('/projects/:id/app-users/:userId', authMiddleware, requireProjectAccess, deleteProjectAppUser)

// Webhooks
projectRouter.get('/projects/:id/webhooks', authMiddleware, requireProjectAccess, listWebhooks)
projectRouter.post('/projects/:id/webhooks', authMiddleware, requireProjectAccess, createWebhook)
projectRouter.put('/projects/:id/webhooks/:webhookId', authMiddleware, requireProjectAccess, updateWebhook)
projectRouter.delete('/projects/:id/webhooks/:webhookId', authMiddleware, requireProjectAccess, deleteWebhook)

// Chat
projectRouter.post('/projects/:id/chat', authMiddleware, requireProjectAccess, sendMessage)
projectRouter.get('/projects/:id/chat', authMiddleware, requireProjectAccess, getMessages)

// OAuth Configuration
projectRouter.post('/projects/:projectId/oauth/configure', authMiddleware, requireProjectAccess, analyticsMiddleware, configureOAuthProvider)
projectRouter.get('/projects/:projectId/oauth/configure', authMiddleware, requireProjectAccess, analyticsMiddleware, getOAuthProviderConfig)

export default projectRouter
