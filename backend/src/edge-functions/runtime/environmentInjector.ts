import mongoose from 'mongoose'
import { decryptURI } from '@/utils/encryption'
import { IEdgeFunction } from '../models/function'

/**
 * EnvironmentInjector: Safely decrypts and injects secrets into function execution context
 * Features:
 * - Decrypts secrets using AES-256-CBC
 * - Only injects secrets used by the function
 * - Logs secret access for audit trail
 * - Validates secret existence
 */
export class EnvironmentInjector {
  /**
   * Inject secrets into function execution
   */
  static async injectSecrets(options: {
    projectId: string
    function: IEdgeFunction
    secretModel: mongoose.Model<any>
    requestId?: string
  }): Promise<Record<string, string>> {
    const injected: Record<string, string> = {}

    // If function doesn't require secrets, return empty object
    if (!options.function.require_secrets || options.function.require_secrets.length === 0) {
      return injected
    }

    try {
      // Find all required secrets for this project
      const secrets = await options.secretModel.find({
        project_id: options.projectId,
        name: { $in: options.function.require_secrets },
        is_active: true
      })

      // Check for missing secrets
      const foundSecretNames = secrets.map((s: any) => s.name)
      const missingSecrets = options.function.require_secrets.filter(
        name => !foundSecretNames.includes(name)
      )

      if (missingSecrets.length > 0) {
        console.warn(
          `Function ${options.function._id} requires missing secrets: ${missingSecrets.join(', ')}`
        )
      }

      // Decrypt and inject each secret
      for (const secret of secrets) {
        try {
          const decrypted = EnvironmentInjector.decryptSecret(
            secret.value_encrypted,
            secret.iv
          )
          injected[secret.name] = decrypted

          // Update last_used_at for audit trail
          await options.secretModel.updateOne(
            { _id: secret._id },
            { last_used_at: new Date() }
          )
        } catch (error) {
          console.error(`Failed to decrypt secret ${secret.name}:`, error)
          // Don't inject this secret if decryption fails
        }
      }

      return injected
    } catch (error) {
      console.error('Error injecting secrets:', error)
      // Return empty object on error (function will execute without secrets)
      return {}
    }
  }

  /**
   * Decrypt a single secret value
   * Uses AES-256-CBC encryption with IV
   */
  private static decryptSecret(valueEncrypted: string, iv: string): string {
    try {
      const crypto = require('crypto')

      // Get encryption key from environment
      const secret = process.env.ENCRYPTION_SECRET
      if (!secret) {
        throw new Error('ENCRYPTION_SECRET environment variable is not set')
      }

      const key = crypto.createHash('sha256').update(secret).digest('hex')
      const ivBuffer = Buffer.from(iv, 'hex')
      const encryptedBuffer = Buffer.from(valueEncrypted, 'hex')

      const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'hex'), ivBuffer)
      let decrypted = decipher.update(encryptedBuffer, undefined, 'utf8')
      decrypted += decipher.final('utf8')

      return decrypted
    } catch (error) {
      throw new Error(`Failed to decrypt secret: ${error}`)
    }
  }

  /**
   * Encrypt a secret value for storage
   * Used when creating/updating secrets
   */
  static encryptSecret(value: string): { encrypted: string; iv: string } {
    try {
      const crypto = require('crypto')

      // Get encryption key from environment
      const secret = process.env.ENCRYPTION_SECRET
      if (!secret) {
        throw new Error('ENCRYPTION_SECRET environment variable is not set')
      }

      const key = crypto.createHash('sha256').update(secret).digest('hex')
      const iv = crypto.randomBytes(16)
      const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv)

      let encrypted = cipher.update(value, 'utf8', 'hex')
      encrypted += cipher.final('hex')

      return {
        encrypted,
        iv: iv.toString('hex')
      }
    } catch (error) {
      throw new Error(`Failed to encrypt secret: ${error}`)
    }
  }
}
