import { Response } from 'express'
import { AuthRequest } from '@/core/authMiddleware'
import FunctionSecret from '../models/secret'
import { EnvironmentInjector } from '../runtime/environmentInjector'

/**
 * Create a new secret
 */
export const createSecret = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params
    const { name, value, description } = req.body

    if (!name || !value) {
      res.status(400).json({ error: 'name and value are required' })
      return
    }

    // Validate secret name format
    if (!/^[A-Z_][A-Z0-9_]*$/.test(name)) {
      res.status(400).json({
        error:
          'Secret name must start with a letter or underscore and contain only uppercase letters, numbers, and underscores'
      })
      return
    }

    // Check if secret already exists
    const existing = await FunctionSecret.findOne({ project_id: projectId, name })
    if (existing) {
      res.status(409).json({ error: 'Secret with this name already exists' })
      return
    }

    // Encrypt the value
    const { encrypted, iv } = EnvironmentInjector.encryptSecret(value)

    const secret = new FunctionSecret({
      project_id: projectId,
      name,
      value_encrypted: encrypted,
      iv,
      description: description || ''
    })

    const saved = await secret.save()

    res.status(201).json({
      success: true,
      secret: {
        name: saved.name,
        description: saved.description,
        created_at: saved.created_at
      }
    })
  } catch (error) {
    console.error('Error creating secret:', error)
    res.status(500).json({ error: 'Failed to create secret' })
  }
}

/**
 * List secrets (names only, not values)
 */
export const listSecrets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params
    const { limit = 20, offset = 0 } = req.query

    const secrets = await FunctionSecret.find({
      project_id: projectId,
      is_active: true
    })
      .select('name description created_at updated_at last_used_at')
      .limit(Math.min(parseInt(limit as string) || 20, 100))
      .skip(parseInt(offset as string) || 0)
      .sort({ created_at: -1 })

    const total = await FunctionSecret.countDocuments({
      project_id: projectId,
      is_active: true
    })

    res.json({
      success: true,
      secrets: secrets.map(s => ({
        name: s.name,
        description: s.description,
        created_at: s.created_at,
        updated_at: s.updated_at,
        last_used_at: s.last_used_at
      })),
      total,
      limit: parseInt(limit as string) || 20,
      offset: parseInt(offset as string) || 0
    })
  } catch (error) {
    console.error('Error listing secrets:', error)
    res.status(500).json({ error: 'Failed to list secrets' })
  }
}

/**
 * Update a secret value
 */
export const updateSecret = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, secretName } = req.params
    const { value, description } = req.body

    if (!value) {
      res.status(400).json({ error: 'value is required' })
      return
    }

    const secret = await FunctionSecret.findOne({
      project_id: projectId,
      name: secretName,
      is_active: true
    })

    if (!secret) {
      res.status(404).json({ error: 'Secret not found' })
      return
    }

    // Encrypt the new value
    const { encrypted, iv } = EnvironmentInjector.encryptSecret(value)
    secret.value_encrypted = encrypted
    secret.iv = iv

    if (description !== undefined) {
      secret.description = description
    }

    const updated = await secret.save()

    res.json({
      success: true,
      secret: {
        name: updated.name,
        description: updated.description,
        updated_at: updated.updated_at
      }
    })
  } catch (error) {
    console.error('Error updating secret:', error)
    res.status(500).json({ error: 'Failed to update secret' })
  }
}

/**
 * Delete a secret
 */
export const deleteSecret = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, secretName } = req.params

    const secret = await FunctionSecret.findOne({
      project_id: projectId,
      name: secretName,
      is_active: true
    })

    if (!secret) {
      res.status(404).json({ error: 'Secret not found' })
      return
    }

    // Soft delete
    secret.is_active = false
    await secret.save()

    res.json({ success: true, message: 'Secret deleted' })
  } catch (error) {
    console.error('Error deleting secret:', error)
    res.status(500).json({ error: 'Failed to delete secret' })
  }
}
