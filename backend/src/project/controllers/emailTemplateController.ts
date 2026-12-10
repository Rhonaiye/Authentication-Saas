/**
 * Email Template Controller
 * Handles CRUD operations and preview/test functionality for email templates
 */

import { Request, Response } from 'express'
import { getModelFactory } from '@/project/models/modelFactory'
import { getEmailTemplateManager, EmailTemplateType } from '@/utils/emailTemplateManager'
import { validateTemplateSyntax, renderTemplate, renderSubject } from '@/utils/templateEngine'
import { sendTransactionalEmail } from '@/utils/emailService'
import { logProjectAction } from '@/utils/auditService'
import { getConnectionManager } from '@/core/connectionManager'
import Project from '@/platform/models/project'

// Extend Express Request to include project context
declare global {
  namespace Express {
    interface Request {
      projectId?: string
      userId?: string
    }
  }
}

/**
 * List all email templates for a project
 * GET /projects/:projectId/email-templates
 */
export const listTemplates = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params

    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' })
    }

    // Get project and connection
    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EmailTemplateModel = modelFactory.getEmailTemplateModel(connection)

    const templateManager = getEmailTemplateManager()
    const templates = await templateManager.getAllTemplates(EmailTemplateModel, projectId)

    res.json(templates)
  } catch (error) {
    console.error('Error listing templates:', error)
    res.status(500).json({ error: 'Failed to list templates' })
  }
}

/**
 * Get a single email template with preview variables
 * GET /projects/:projectId/email-templates/:type
 */
export const getTemplate = async (req: Request, res: Response) => {
  try {
    const { projectId, type } = req.params

    if (!projectId || !type) {
      return res.status(400).json({ error: 'Project ID and template type are required' })
    }

    if (!isValidTemplateType(type)) {
      return res.status(400).json({ error: 'Invalid template type' })
    }

    // Get project and connection
    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EmailTemplateModel = modelFactory.getEmailTemplateModel(connection)

    const templateManager = getEmailTemplateManager()

    // Get the template (custom or default)
    const template = await templateManager.getTemplate(
      EmailTemplateModel,
      projectId,
      type as EmailTemplateType
    )

    // Return both the template and the default template for reference
    const defaultTemplate = require('@/utils/defaultEmailTemplates').DEFAULT_EMAIL_TEMPLATES[type]

    res.json({
      current: template,
      default: defaultTemplate,
      availableVariables: defaultTemplate.variables.available
    })
  } catch (error) {
    console.error('Error getting template:', error)
    res.status(500).json({ error: 'Failed to get template' })
  }
}

/**
 * Update an email template
 * PUT /projects/:projectId/email-templates/:type
 */
export const updateTemplate = async (req: Request, res: Response) => {
  try {
    const { projectId, type } = req.params
    const { subjectTemplate, htmlTemplate, plainTextTemplate, variables } = req.body

    if (!projectId || !type) {
      return res.status(400).json({ error: 'Project ID and template type are required' })
    }

    if (!isValidTemplateType(type)) {
      return res.status(400).json({ error: 'Invalid template type' })
    }

    // Validate required fields
    if (!subjectTemplate || !htmlTemplate) {
      return res.status(400).json({ error: 'Subject and HTML template are required' })
    }

    // Validate template syntax
    const subjectValidation = validateTemplateSyntax(subjectTemplate)
    if (!subjectValidation.valid) {
      return res.status(400).json({ error: `Subject template syntax error: ${subjectValidation.error}` })
    }

    const htmlValidation = validateTemplateSyntax(htmlTemplate)
    if (!htmlValidation.valid) {
      return res.status(400).json({ error: `HTML template syntax error: ${htmlValidation.error}` })
    }

    if (plainTextTemplate) {
      const textValidation = validateTemplateSyntax(plainTextTemplate)
      if (!textValidation.valid) {
        return res.status(400).json({ error: `Plain text template syntax error: ${textValidation.error}` })
      }
    }

    // Validate template size
    if (subjectTemplate.length > 500) {
      return res.status(400).json({ error: 'Subject template is too long (max 500 characters)' })
    }
    if (htmlTemplate.length > 50000) {
      return res.status(400).json({ error: 'HTML template is too long (max 50000 characters)' })
    }

    // Get project and connection
    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EmailTemplateModel = modelFactory.getEmailTemplateModel(connection)

    // Create or update template
    const template = await EmailTemplateModel.findOneAndUpdate(
      {
        projectId,
        type,
        isCustom: true
      },
      {
        projectId,
        type,
        subjectTemplate,
        htmlTemplate,
        plainTextTemplate: plainTextTemplate || null,
        variables: variables || { available: [], examples: {} },
        isCustom: true,
        isActive: true,
        createdBy: (req as any).user?.userId || (req as any).apiKeyUserId || 'system'
      },
      { upsert: true, new: true }
    )

    // Invalidate cache
    getEmailTemplateManager().invalidateCache(projectId, type as EmailTemplateType)

    // Log the action
    await logProjectAction(connection, {
      actor: (req as any).user?.userId || (req as any).apiKeyUserId || 'system',
      action: 'update',
      resource: 'email_template',
      resourceId: template._id,
      changes: { type, isCustom: true }
    })

    res.json(template)
  } catch (error) {
    console.error('Error updating template:', error)
    res.status(500).json({ error: 'Failed to update template' })
  }
}

/**
 * Reset template to default
 * POST /projects/:projectId/email-templates/:type/reset
 */
export const resetTemplate = async (req: Request, res: Response) => {
  try {
    const { projectId, type } = req.params

    if (!projectId || !type) {
      return res.status(400).json({ error: 'Project ID and template type are required' })
    }

    if (!isValidTemplateType(type)) {
      return res.status(400).json({ error: 'Invalid template type' })
    }

    // Get project and connection
    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EmailTemplateModel = modelFactory.getEmailTemplateModel(connection)

    // Delete custom template
    const result = await EmailTemplateModel.deleteOne({
      projectId,
      type,
      isCustom: true
    })

    // Invalidate cache
    getEmailTemplateManager().invalidateCache(projectId, type as EmailTemplateType)

    // Log the action
    await logProjectAction(connection, {
      actor: (req as any).user?.userId || (req as any).apiKeyUserId || 'system',
      action: 'reset',
      resource: 'email_template',
      resourceId: null,
      changes: { type, action: 'reset_to_default' }
    })

    res.json({ success: true, message: 'Template reset to default', deletedCount: result.deletedCount })
  } catch (error) {
    console.error('Error resetting template:', error)
    res.status(500).json({ error: 'Failed to reset template' })
  }
}

/**
 * Send a test/preview email
 * POST /projects/:projectId/email-templates/:type/preview
 */
export const previewTemplate = async (req: Request, res: Response) => {
  try {
    const { projectId, type } = req.params
    const { recipientEmail, previewVariables } = req.body

    if (!projectId || !type) {
      return res.status(400).json({ error: 'Project ID and template type are required' })
    }

    if (!isValidTemplateType(type)) {
      return res.status(400).json({ error: 'Invalid template type' })
    }

    // Validate recipient email
    if (!recipientEmail || !isValidEmail(recipientEmail)) {
      return res.status(400).json({ error: 'Valid recipient email is required' })
    }

    // Get project and connection
    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)
    const EmailTemplateModel = modelFactory.getEmailTemplateModel(connection)

    const templateManager = getEmailTemplateManager()

    // Get the template
    const template = await templateManager.getTemplate(
      EmailTemplateModel,
      projectId,
      type as EmailTemplateType
    )

    // Prepare preview variables
    const defaultTemplate = require('@/utils/defaultEmailTemplates').DEFAULT_EMAIL_TEMPLATES[type]
    const variables = {
      ...defaultTemplate.variables.examples,
      ...previewVariables
    }

    // Render the template
    try {
      const subject = renderSubject(template.subjectTemplate, variables)
      const html = renderTemplate(template.htmlTemplate, variables)
      const text = template.plainTextTemplate
        ? renderTemplate(template.plainTextTemplate, variables)
        : undefined

      // Send preview email
      await sendTransactionalEmail({
        to: recipientEmail,
        subject: `[PREVIEW] ${subject}`,
        html,
        text
      })

      res.json({
        success: true,
        message: 'Preview email sent',
        previewData: {
          subject,
          htmlPreview: html.substring(0, 500) // Show first 500 chars
        }
      })
    } catch (renderError) {
      return res.status(400).json({ error: `Template rendering error: ${renderError instanceof Error ? renderError.message : 'Unknown error'}` })
    }
  } catch (error) {
    console.error('Error sending preview email:', error)
    res.status(500).json({ error: 'Failed to send preview email' })
  }
}

/**
 * Helper function to validate email address
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Helper function to validate template type
 */
function isValidTemplateType(type: any): type is EmailTemplateType {
  const validTypes: EmailTemplateType[] = [
    'verification',
    'password_reset',
    'magic_link',
    'role_change',
    'project_invitation',
    'signup_confirmation'
  ]
  return validTypes.includes(type)
}
