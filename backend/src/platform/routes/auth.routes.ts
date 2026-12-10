import { Router } from 'express'
import {
  registerPlatformUser,
  loginPlatformUser,
  logoutPlatformUser,
  refreshAccessToken,
  verifyEmail,
  requestPasswordReset,
  confirmPasswordReset
} from '../controllers/auth.controller'
import { authMiddleware } from '@/core/authMiddleware'
import { authLimiter, passwordResetLimiter } from '@/core/rateLimiters'
import { validate } from '@/core/validate'
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from '@/core/schemas/auth.schema'

const authRouter = Router()

// Public routes
authRouter.post('/auth/register', authLimiter, validate(registerSchema), registerPlatformUser)
authRouter.post('/auth/login', authLimiter, validate(loginSchema), loginPlatformUser)
authRouter.post('/auth/verify-email', verifyEmail)
authRouter.post('/auth/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), requestPasswordReset)
authRouter.post('/auth/reset-password', passwordResetLimiter, validate(resetPasswordSchema), confirmPasswordReset)
authRouter.post('/auth/refresh-token', refreshAccessToken)

// Protected routes
authRouter.post('/auth/logout', authMiddleware, logoutPlatformUser)

export default authRouter
