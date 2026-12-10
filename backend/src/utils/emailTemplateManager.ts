/**
 * Email Template Manager Service
 * Handles loading and caching of email templates
 * Falls back to default templates if custom templates don't exist
 */

import mongoose from 'mongoose'
import { DEFAULT_EMAIL_TEMPLATES } from './defaultEmailTemplates'

export type EmailTemplateType =
  | 'verification'
  | 'password_reset'
  | 'magic_link'
  | 'role_change'
  | 'project_invitation'
  | 'signup_confirmation'

export interface EmailTemplateData {
  _id?: string
  projectId: string
  type: EmailTemplateType
  subjectTemplate: string
  htmlTemplate: string
  plainTextTemplate?: string
  variables: {
    available: string[]
    examples: Record<string, string>
  }
  isCustom: boolean
  isActive: boolean
  createdBy?: string
  createdAt?: Date
  updatedAt?: Date
}

/**
 * Email Template Manager
 * Provides methods to load templates with automatic fallback to defaults
 */
export class EmailTemplateManager {
  private cache: Map<string, EmailTemplateData> = new Map()
  private cacheExpiry: Map<string, number> = new Map()
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  /**
   * Get template by project ID and type
   * Tries custom template first, falls back to default
   * Uses cache to avoid repeated database queries
   * @param EmailTemplateModel - The Mongoose model for EmailTemplate
   * @param projectId - The project ID
   * @param type - The template type
   * @returns The email template data
   */
  async getTemplate(
    EmailTemplateModel: mongoose.Model<any>,
    projectId: string,
    type: EmailTemplateType
  ): Promise<EmailTemplateData> {
    const cacheKey = `${projectId}:${type}`

    // Check cache first
    if (this.cache.has(cacheKey)) {
      const expiry = this.cacheExpiry.get(cacheKey)
      if (expiry && Date.now() < expiry) {
        return this.cache.get(cacheKey)!
      }
      // Cache expired, remove it
      this.cache.delete(cacheKey)
      this.cacheExpiry.delete(cacheKey)
    }

    // Try to load custom template from database
    try {
      const customTemplate = await EmailTemplateModel.findOne({
        projectId,
        type,
        isCustom: true
      })

      if (customTemplate && customTemplate.isActive) {
        const templateData = customTemplate.toObject() as EmailTemplateData
        this.setCacheWithTTL(cacheKey, templateData)
        return templateData
      }
    } catch (error) {
      console.error(`Error loading custom template for project ${projectId}:`, error)
      // Continue to default template on error
    }

    // Fall back to default template
    const defaultTemplate = DEFAULT_EMAIL_TEMPLATES[type]
    if (!defaultTemplate) {
      throw new Error(`No template found for type: ${type}`)
    }

    const defaultTemplateData: EmailTemplateData = {
      projectId,
      type,
      subjectTemplate: defaultTemplate.subjectTemplate,
      htmlTemplate: defaultTemplate.htmlTemplate,
      plainTextTemplate: defaultTemplate.plainTextTemplate,
      variables: defaultTemplate.variables,
      isCustom: false,
      isActive: true
    }

    this.setCacheWithTTL(cacheKey, defaultTemplateData)
    return defaultTemplateData
  }

  /**
   * Get all templates for a project (including defaults for missing custom ones)
   * @param EmailTemplateModel - The Mongoose model for EmailTemplate
   * @param projectId - The project ID
   * @returns Array of all templates for the project
   */
  async getAllTemplates(
    EmailTemplateModel: mongoose.Model<any>,
    projectId: string
  ): Promise<EmailTemplateData[]> {
    const templates: EmailTemplateData[] = []
    const templateTypes: EmailTemplateType[] = [
      'verification',
      'password_reset',
      'magic_link',
      'role_change',
      'project_invitation',
      'signup_confirmation'
    ]

    for (const type of templateTypes) {
      try {
        const template = await this.getTemplate(EmailTemplateModel, projectId, type)
        templates.push(template)
      } catch (error) {
        console.error(`Error getting template ${type}:`, error)
      }
    }

    return templates
  }

  /**
   * Invalidate cache for a specific project template or all templates from a project
   * @param projectId - The project ID
   * @param type - Optional template type; if not provided, clears all templates for the project
   */
  invalidateCache(projectId: string, type?: EmailTemplateType): void {
    if (type) {
      const cacheKey = `${projectId}:${type}`
      this.cache.delete(cacheKey)
      this.cacheExpiry.delete(cacheKey)
    } else {
      // Clear all templates for this project
      for (const [key] of this.cache) {
        if (key.startsWith(`${projectId}:`)) {
          this.cache.delete(key)
          this.cacheExpiry.delete(key)
        }
      }
    }
  }

  /**
   * Clear entire cache
   * Useful for testing or manual cache clearing
   */
  clearCache(): void {
    this.cache.clear()
    this.cacheExpiry.clear()
  }

  /**
   * Set cache with TTL
   * @param key - Cache key
   * @param value - Cache value
   */
  private setCacheWithTTL(key: string, value: EmailTemplateData): void {
    this.cache.set(key, value)
    this.cacheExpiry.set(key, Date.now() + this.CACHE_TTL)
  }
}

// Global singleton instance
let emailTemplateManager: EmailTemplateManager | null = null

/**
 * Get or create the global EmailTemplateManager instance
 */
export const getEmailTemplateManager = (): EmailTemplateManager => {
  if (!emailTemplateManager) {
    emailTemplateManager = new EmailTemplateManager()
  }
  return emailTemplateManager
}
