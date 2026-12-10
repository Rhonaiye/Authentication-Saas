import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '@/utils/jwt'

export interface AuthRequest extends Request {
  user?: {
    userId: string
    email: string
    role: string
  }
}

export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader) {
      res.status(401).json({ error: 'Missing authorization header' })
      return
    }

    const parts = authHeader.split(' ')
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res
        .status(401)
        .json({ error: 'Invalid authorization header format' })
      return
    }

    const token = parts[1]
    const decoded = verifyAccessToken(token)
    req.user = decoded
    next()
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Authentication failed'
    res.status(401).json({ error: message })
  }
}

export const extractUser = (req: AuthRequest) => req.user
