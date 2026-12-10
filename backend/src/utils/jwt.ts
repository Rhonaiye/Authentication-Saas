import jwt from 'jsonwebtoken'

interface TokenPayload {
  userId: string
  email: string
  role: string
}

interface RefreshTokenPayload {
  userId: string
}

export const generateAccessToken = (
  userId: string,
  email: string,
  role: string
): string => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  const payload: TokenPayload = {
    userId,
    email,
    role
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '24h'
  return jwt.sign(payload, secret, { expiresIn } as any)
}

export const generateRefreshToken = (userId: string): string => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  const payload: RefreshTokenPayload = {
    userId
  }

  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  return jwt.sign(payload, secret, { expiresIn } as any)
}

export const verifyAccessToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  try {
    const decoded = jwt.verify(token, secret) as TokenPayload
    return decoded
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Access token has expired')
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid access token')
    }
    throw error
  }
}

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  try {
    const decoded = jwt.verify(token, secret) as RefreshTokenPayload
    return decoded
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Refresh token has expired')
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid refresh token')
    }
    throw error
  }
}
