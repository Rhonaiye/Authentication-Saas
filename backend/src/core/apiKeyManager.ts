import crypto from 'crypto'
import ApiKey from '@/platform/models/apiKey'
import { Types } from 'mongoose'

const generateRandomKey = (): string => {
  return crypto.randomBytes(32).toString('hex')
}

const hashApiKey = (key: string): string => {
  return crypto.createHash('sha256').update(key).digest('hex')
}

export const generateApiKey = async (
  userId: string | Types.ObjectId,
  name: string,
  projectId?: string | Types.ObjectId
): Promise<string> => {
  const key = generateRandomKey()
  const keyHash = hashApiKey(key)
  const keyPrefix = key.substring(0, 8)

  // If projectId is provided, deactivate existing project keys first
  if (projectId) {
    await ApiKey.updateMany(
      { project_id: projectId, is_active: true },
      { is_active: false }
    )
  }

  await ApiKey.create({
    user_id: userId,
    project_id: projectId || null,
    key_hash: keyHash,
    key_prefix: keyPrefix,
    name
  })

  return key
}

export const validateApiKey = async (
  key: string
): Promise<{ userId: string; keyId: string; projectId?: string } | null> => {
  const keyHash = hashApiKey(key)
  const apiKey = await ApiKey.findOne({
    key_hash: keyHash,
    is_active: true
  })

  if (!apiKey) {
    return null
  }

  // Update last used time
  apiKey.last_used_at = new Date()
  await apiKey.save()

  return {
    userId: apiKey.user_id.toString(),
    keyId: apiKey._id.toString(),
    projectId: apiKey.project_id?.toString()
  }
}

export const revokeApiKey = async (keyId: string): Promise<void> => {
  await ApiKey.findByIdAndUpdate(keyId, { is_active: false })
}

export const listApiKeys = async (
  userId: string | Types.ObjectId,
  projectId?: string | Types.ObjectId
): Promise<any[]> => {
  const query: any = { user_id: userId }
  if (projectId) {
    query.project_id = projectId
  }

  const keys = await ApiKey.find(query).select(
    '-key_hash'
  )
  return keys
}
