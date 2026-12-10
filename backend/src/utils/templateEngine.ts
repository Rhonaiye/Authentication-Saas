/**
 * Template rendering engine for email templates
 * Uses Handlebars for template variable substitution
 */

import Handlebars from 'handlebars'

/**
 * Register Handlebars helpers for common operations
 */
function registerHelpers() {
  // Handlebars helpers are already registered by default
  // Add custom helpers as needed

  Handlebars.registerHelper('ifEqual', function(a, b, options) {
    return a === b ? options.fn(this) : options.inverse(this)
  })
}

// Register helpers on module load
registerHelpers()

export interface TemplateRenderOptions {
  template: string
  variables: Record<string, any>
}

/**
 * Render a Handlebars template with the provided variables
 * @param template - The Handlebars template string
 * @param variables - The variables to substitute in the template
 * @returns The rendered template string
 * @throws Error if template compilation fails
 */
export const renderTemplate = (template: string, variables: Record<string, any>): string => {
  try {
    const compiled = Handlebars.compile(template)
    return compiled(variables)
  } catch (error) {
    console.error('Template rendering error:', error)
    throw new Error(`Failed to render template: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Validate Handlebars template syntax without rendering
 * @param template - The template string to validate
 * @returns Object with validation status and optional error message
 */
export const validateTemplateSyntax = (template: string): { valid: boolean; error?: string } => {
  try {
    Handlebars.compile(template)
    return { valid: true }
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown syntax error'
    }
  }
}

/**
 * Extract all variable references from a template
 * Returns all {{variable}} placeholders found in the template
 * @param template - The template string to analyze
 * @returns Array of variable names found in the template
 */
export const extractVariables = (template: string): string[] => {
  const variableRegex = /\{\{([^}]+)\}\}/g
  const variables = new Set<string>()

  let match
  while ((match = variableRegex.exec(template)) !== null) {
    // Extract the base variable name (before any helpers or conditions)
    const varName = match[1].trim().split(/\s+/)[0]
    variables.add(varName)
  }

  return Array.from(variables)
}

/**
 * Check if a template has all required variables
 * @param template - The template string to check
 * @param requiredVariables - Array of required variable names
 * @returns Object with check status and missing variables if any
 */
export const validateTemplateVariables = (
  template: string,
  requiredVariables: string[]
): { valid: boolean; missing?: string[] } => {
  const foundVariables = extractVariables(template)
  const missing = requiredVariables.filter(v => !foundVariables.includes(v))

  return {
    valid: missing.length === 0,
    ...(missing.length > 0 && { missing })
  }
}

/**
 * Render a subject line template (usually shorter)
 * @param subjectTemplate - The subject template string
 * @param variables - The variables to substitute
 * @returns The rendered subject line (truncated to 255 chars for email standards)
 */
export const renderSubject = (subjectTemplate: string, variables: Record<string, any>): string => {
  const rendered = renderTemplate(subjectTemplate, variables)
  return rendered.substring(0, 255)
}

/**
 * Render both HTML and plain text versions of a template
 * @param htmlTemplate - The HTML template
 * @param plainTextTemplate - The plain text template
 * @param variables - The variables to substitute
 * @returns Object with rendered HTML and plain text
 */
export const renderEmailFull = (
  htmlTemplate: string,
  plainTextTemplate: string | null | undefined,
  variables: Record<string, any>
): { html: string; text?: string } => {
  const html = renderTemplate(htmlTemplate, variables)
  const text = plainTextTemplate ? renderTemplate(plainTextTemplate, variables) : undefined

  return {
    html,
    ...(text && { text })
  }
}
