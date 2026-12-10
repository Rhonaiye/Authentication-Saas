import bcrypt from 'bcryptjs'
import crypto from 'crypto'

const hashPlatformUserPassword = async (password: string) => {
  return await bcrypt.hash(password, 10)
}

export { hashPlatformUserPassword }

// Database URI encryption for external project databases
const getEncryptionKey = (): string => {
  const secret = process.env.ENCRYPTION_SECRET
  if (!secret) {
    throw new Error('ENCRYPTION_SECRET environment variable is not set')
  }
  return crypto.createHash('sha256').update(secret).digest('hex')
}

export const encryptURI = (uri: string): string => {
  try {
    const key = getEncryptionKey()
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv)
    let encrypted = cipher.update(uri, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    return iv.toString('hex') + ':' + encrypted
  } catch (error) {
    console.error('Encryption error:', error)
    throw new Error('Failed to encrypt URI')
  }
}

export const decryptURI = (encryptedData: string): string => {
  try {
    const key = getEncryptionKey()
    const [ivHex, encrypted] = encryptedData.split(':')
    const iv = Buffer.from(ivHex, 'hex')
    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex'),
      iv
    )
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  } catch (error) {
    console.error('Decryption error:', error)
    throw new Error('Failed to decrypt URI')
  }
}
