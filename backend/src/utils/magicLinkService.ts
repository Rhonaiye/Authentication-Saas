/**
 * Magic Link Service
 * Passwordless authentication via email tokens
 */
import crypto from 'crypto'
import { sendMagicLinkEmail as sendEmail } from './emailService'
import mongoose from 'mongoose'

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000'

export interface MagicLinkResult {
  tokenHash: string
  expiresAt: Date
}

/**
 * Generate a cryptographically secure magic link token
 */
export const generateMagicLinkToken = (): { token: string; tokenHash: string } => {
  const token = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  return { token, tokenHash }
}

/**
 * Hash a magic link token for secure storage
 */
export const hashMagicLinkToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Send magic link email to user
 */
export const sendMagicLinkEmail = async (
  email: string,
  token: string,
  projectId: string,
  projectName: string,
  apiKey?: string,
  templateModel?: mongoose.Model<any>
): Promise<void> => {
  // Use the unified email service which handles templates and rendering
  return sendEmail(
    email,
    token,
    projectId,
    projectName,
    templateModel,
    apiKey
  )
}
