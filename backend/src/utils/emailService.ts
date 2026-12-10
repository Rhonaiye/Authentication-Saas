/**
 * Email Service with Template Support
 * Sends transactional emails using customizable Handlebars templates
 */

import { Resend } from 'resend'
import { renderTemplate, renderSubject } from './templateEngine'
import { getEmailTemplateManager, EmailTemplateType } from './emailTemplateManager'
import { DEFAULT_EMAIL_TEMPLATES } from './defaultEmailTemplates'
import type mongoose from 'mongoose'

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000'
const FROM_EMAIL = process.env.FROM_EMAIL || 'CloudSpak <noreply@cloudspak.com>'

const getResendClient = (apiKey?: string): Resend => {
  const finalApiKey = apiKey || process.env.RESEND_API_KEY
  if (!finalApiKey) {
    console.warn('RESEND_API_KEY not set and no project key provided')
  }
  return new Resend(finalApiKey)
}

export interface TransactionalEmailOptions {
  to: string
  subject: string
  html: string
  text?: string
  apiKey?: string
}

/**
 * Core function for sending all transactional emails
 */
export const sendTransactionalEmail = async (options: TransactionalEmailOptions): Promise<void> => {
  try {
    const { to, subject, html, text, apiKey } = options
    const resend = getResendClient(apiKey)

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
      ...(text && { text })
    })
  } catch (error) {
    console.error('Failed to send transactional email:', error)
    throw new Error(`Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Helper to get merged variables with system defaults
 */
const getMergedVariables = (customVariables: Record<string, any>) => {
  return {
    project_name: 'CloudSpak',
    company_name: 'CloudSpak',
    brand_color: '#3b82f6',
    logo_url: '',
    support_email: 'support@cloudspak.com',
    current_year: new Date().getFullYear().toString(),
    ...customVariables
  }
}

/**
 * Helper to send an email using a template type (custom or default)
 */
const sendEmailWithTemplate = async (
  email: string,
  type: EmailTemplateType,
  variables: Record<string, any>,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  let subjectTemplate: string
  let htmlTemplate: string
  let plainTextTemplate: string | undefined

  const mergedVariables = getMergedVariables(variables)

  // 1. Try to load custom template if project context is provided
  if (projectId && templateModel) {
    try {
      const templateManager = getEmailTemplateManager()
      const template = await templateManager.getTemplate(templateModel, projectId, type)
      subjectTemplate = template.subjectTemplate
      htmlTemplate = template.htmlTemplate
      plainTextTemplate = template.plainTextTemplate
    } catch (error) {
      console.warn(`Failed to load custom template for ${type}, falling back to default:`, error)
      const def = DEFAULT_EMAIL_TEMPLATES[type]
      subjectTemplate = def.subjectTemplate
      htmlTemplate = def.htmlTemplate
      plainTextTemplate = def.plainTextTemplate
    }
  } else {
    // 2. Use default template directly
    const def = DEFAULT_EMAIL_TEMPLATES[type]
    if (!def) throw new Error(`Default template not found for type: ${type}`)
    subjectTemplate = def.subjectTemplate
    htmlTemplate = def.htmlTemplate
    plainTextTemplate = def.plainTextTemplate
  }

  // Render
  const subject = renderSubject(subjectTemplate, mergedVariables)
  const html = renderTemplate(htmlTemplate, mergedVariables)
  const text = plainTextTemplate ? renderTemplate(plainTextTemplate, mergedVariables) : undefined

  return await sendTransactionalEmail({
    to: email,
    subject,
    html,
    text,
    apiKey
  })
}

/**
 * Send email verification email
 */
export const sendVerificationEmail = async (
  email: string,
  token: string,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const verificationLink = `${FRONTEND_URL}/auth/verify-email?token=${token}`
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    verification_link: verificationLink,
    token_expiry: '24 hours',
  }

  return sendEmailWithTemplate(email, 'verification', variables, projectId, templateModel, apiKey)
}

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (
  email: string,
  token: string,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const resetLink = `${FRONTEND_URL}/auth/reset-password?token=${token}`
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    reset_password_link: resetLink,
    token_expiry: '1 hour',
  }

  return sendEmailWithTemplate(email, 'password_reset', variables, projectId, templateModel, apiKey)
}

/**
 * Send magic link email for passwordless authentication
 */
export const sendMagicLinkEmail = async (
  email: string,
  token: string,
  projectId: string,
  projectName: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const magicLink = `${FRONTEND_URL}/auth/magic-link?token=${token}`
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    magic_link: magicLink,
    token_expiry: '15 minutes',
    project_name: projectName,
  }

  return sendEmailWithTemplate(email, 'magic_link', variables, projectId, templateModel, apiKey)
}

/**
 * Send role change notification email
 */
export const sendRoleChangeEmail = async (
  email: string,
  projectName: string,
  oldRole: string,
  newRole: string,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    project_name: projectName,
    old_role: oldRole,
    new_role: newRole,
  }

  return sendEmailWithTemplate(email, 'role_change', variables, projectId, templateModel, apiKey)
}

/**
 * Send project invitation email
 */
export const sendProjectInvitationEmail = async (
  email: string,
  projectName: string,
  inviterName: string,
  inviteLink: string,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    project_name: projectName,
    inviter_name: inviterName,
    invite_link: inviteLink,
    invite_expires: '7 days',
  }

  return sendEmailWithTemplate(email, 'project_invitation', variables, projectId, templateModel, apiKey)
}

/**
 * Send signup confirmation email
 */
export const sendSignupConfirmationEmail = async (
  email: string,
  projectName: string,
  signupLink: string,
  projectId?: string,
  templateModel?: mongoose.Model<any>,
  apiKey?: string
): Promise<void> => {
  const variables = {
    user_email: email,
    user_name: email.split('@')[0],
    project_name: projectName,
    signup_link: signupLink,
    welcome_message: `Welcome to ${projectName}! Get started by exploring your dashboard.`,
  }

  return sendEmailWithTemplate(email, 'signup_confirmation', variables, projectId, templateModel, apiKey)
}
