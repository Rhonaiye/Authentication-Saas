import { Response } from 'express'
import {
  generateApiKey,
  listApiKeys,
  revokeApiKey
} from '@/core/apiKeyManager'
import { AuthRequest } from '@/core/authMiddleware'

const createApiKey = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { name } = req.body

    if (!name) {
      res.status(400).json({ error: 'API key name is required' })
      return
    }

    const apiKey = await generateApiKey(user.userId, name)

    res.status(201).json({
      message: 'API key created successfully',
      apiKey,
      note: 'Save this key securely. You will not be able to see it again.'
    })
  } catch (error) {
    console.error('Error creating API key:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const listUserApiKeys = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const apiKeys = await listApiKeys(user.userId)

    res.json({
      apiKeys: apiKeys.map((key: any) => ({
        _id: key._id,
        name: key.name,
        createdAt: key.createdAt,
        last_used_at: key.last_used_at,
        is_active: key.is_active,
        key_prefix: key.key_prefix || 'sk_legacy'
      }))
    })
  } catch (error) {
    console.error('Error listing API keys:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const deleteApiKey = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { keyId } = req.params

    if (!keyId || typeof keyId !== 'string') {
      res.status(400).json({ error: 'Key ID is required' })
      return
    }

    await revokeApiKey(keyId)

    res.json({ message: 'API key deleted successfully' })
  } catch (error) {
    console.error('Error deleting API key:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export {
  createApiKey,
  listUserApiKeys,
  deleteApiKey
}
