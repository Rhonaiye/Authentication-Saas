/**
 * Email Template Routes
 * Handles custom email template management endpoints
 */

import { Router } from 'express'
import {
  listTemplates,
  getTemplate,
  updateTemplate,
  resetTemplate,
  previewTemplate
} from '@/project/controllers/emailTemplateController'
import { requireApiKey } from '@/platform/middleware/apiKeyMiddleware'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '@/platform/middleware/projectMiddleware'

// Middleware: Require Admin role or API Key
const requireAdminOrApiKey = async (req: any, res: any, next: any) => {
  // 1. Try API Key
  const xApiKey = req.headers['x-api-key']
  const authHeader = req.headers.authorization

  // If it looks like an API Key (x-api-key present or non-JWT bearer)
  if (xApiKey || (authHeader && !authHeader.includes('.'))) {
    // For API key auth, directly call next (API key validation happens in middleware)
    return requireApiKey(req, res, next)
  }

  // 2. Try Platform Auth
  return authMiddleware(req, res, () => requireProjectAccess(req, res, next))
}

const emailTemplateRouter = Router({ mergeParams: true })

/**
 * GET /projects/:projectId/email-templates
 * List all email templates
 * Query params: type, customOnly
 */
emailTemplateRouter.get(
  '/projects/:projectId/email-templates',
  requireAdminOrApiKey,
  listTemplates
)

/**
 * GET /projects/:projectId/email-templates/:type
 * Get a specific email template
 */
emailTemplateRouter.get(
  '/projects/:projectId/email-templates/:type',
  requireAdminOrApiKey,
  getTemplate
)

/**
 * PUT /projects/:projectId/email-templates/:type
 * Update an email template
 */
emailTemplateRouter.put(
  '/projects/:projectId/email-templates/:type',
  requireAdminOrApiKey,
  updateTemplate
)

/**
 * POST /projects/:projectId/email-templates/:type/reset
 * Reset template to default
 */
emailTemplateRouter.post(
  '/projects/:projectId/email-templates/:type/reset',
  requireAdminOrApiKey,
  resetTemplate
)

/**
 * POST /projects/:projectId/email-templates/:type/preview
 * Send preview/test email
 */
emailTemplateRouter.post(
  '/projects/:projectId/email-templates/:type/preview',
  requireAdminOrApiKey,
  previewTemplate
)

export default emailTemplateRouter
