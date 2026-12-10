/**
 * Email Template Validation Schemas
 * Using Zod for type-safe request validation
 */

import { z } from 'zod'

export const updateEmailTemplateSchema = z.object({
  body: z.object({
    subjectTemplate: z
      .string()
      .min(1, 'Subject template is required')
      .max(500, 'Subject template must be less than 500 characters'),

    htmlTemplate: z
      .string()
      .min(10, 'HTML template must be at least 10 characters')
      .max(50000, 'HTML template must be less than 50000 characters'),

    plainTextTemplate: z
      .string()
      .max(10000, 'Plain text template must be less than 10000 characters')
      .optional(),

    variables: z
      .object({
        available: z.array(z.string()).optional(),
        examples: z.record(z.any()).optional()
      })
      .optional()
  })
})

export const previewEmailTemplateSchema = z.object({
  body: z.object({
    recipientEmail: z
      .string()
      .email('Valid email address is required'),

    previewVariables: z
      .record(z.any())
      .optional()
  })
})

export const listEmailTemplatesSchema = z.object({
  query: z.object({
    type: z
      .enum(['verification', 'password_reset', 'magic_link', 'role_change', 'project_invitation', 'signup_confirmation'])
      .optional(),

    customOnly: z
      .enum(['true', 'false'])
      .transform(val => val === 'true')
      .optional()
  })
})

export type UpdateEmailTemplateRequest = z.infer<typeof updateEmailTemplateSchema>
export type PreviewEmailTemplateRequest = z.infer<typeof previewEmailTemplateSchema>
export type ListEmailTemplatesQuery = z.infer<typeof listEmailTemplatesSchema>
