import { Router } from 'express'
import {
    projectSignup,
    projectLogin,
    projectForgotPassword,
    projectResetPassword,
    projectSession,
    // 2FA
    setup2FA,
    confirm2FA,
    disable2FA,
    // Magic Links
    requestMagicLink,
    verifyMagicLink,
    // Sessions
    listSessions,
    revokeSession,
    revokeAllSessions,
    trustSession,
    // Security
    listSuspiciousActivity,
    revokeToken,
    unlockUser
} from '@/project/controllers/projectAuth.controller'

import { requireApiKey } from '@/platform/middleware/apiKeyMiddleware'
import { authMiddleware } from '@/core/authMiddleware'
import { requireProjectAccess } from '@/platform/middleware/projectMiddleware'

const requireAdminOrApiKey = async (req: any, res: any, next: any) => {
    // 1. Try API Key
    const xApiKey = req.headers['x-api-key']
    const authHeader = req.headers.authorization

    // If it looks like an API Key (x-api-key present or non-JWT bearer)
    if (xApiKey || (authHeader && !authHeader.includes('.'))) {
        return requireApiKey(req, res, next)
    }

    // 2. Try Platform Auth
    return authMiddleware(req, res, () => requireProjectAccess(req, res, next))
}

import {
    getHostedConfig,
    hostedLogin,
    hostedSignup,
    exchangeAuthCode
} from '@/project/controllers/projectAuthPage.controller'
import {
    initiateOAuthLogin,
    handleOAuthCallback,
    configureOAuthProvider,
    getJwks,
    getAuthStats,
    listOAuthProviders,
} from '@/project/controllers/oauthController'
import { authLimiter, passwordResetLimiter } from '@/core/rateLimiters'
import { validate } from '@/core/validate'
import {
    loginSchema,
    registerSchema,
    forgotPasswordSchema,
    resetPasswordSchema
} from '@/core/schemas/auth.schema'
import { analyticsMiddleware } from '@/core/analyticsMiddleware'

const projectAuthRouter = Router()

/**
 * ──────────────────────────────────────────────
 *  Hosted UI & OAuth-like Flow
 * ──────────────────────────────────────────────
 */

// These are public (branded UI) and skip the generic API Key requirement
projectAuthRouter.get(
    '/projects/:projectId/auth/hosted/config',
    analyticsMiddleware,
    getHostedConfig
)

projectAuthRouter.post(
    '/projects/:projectId/auth/hosted/login',
    analyticsMiddleware,
    authLimiter,
    hostedLogin
)

projectAuthRouter.post(
    '/projects/:projectId/auth/hosted/signup',
    analyticsMiddleware,
    authLimiter,
    hostedSignup
)

projectAuthRouter.post(
    '/projects/:projectId/auth/hosted/exchange',
    analyticsMiddleware,
    exchangeAuthCode
)

// ── JWKS (Edge-cacheable public key set for stateless JWT verification) ──
projectAuthRouter.get(
    '/projects/:projectId/auth/.well-known/jwks.json',
    getJwks  // No auth required; aggressively cached
)

// ── Auth Usage Stats (for Developer Console) ──
projectAuthRouter.get(
    '/projects/:projectId/auth/stats',
    requireAdminOrApiKey,
    getAuthStats
)

// ── List Available OAuth Providers ──
projectAuthRouter.get(
    '/projects/:projectId/oauth/providers',
    requireAdminOrApiKey,
    listOAuthProviders
)

projectAuthRouter.post(
    '/projects/:projectId/oauth/initiate',
    analyticsMiddleware,
    initiateOAuthLogin
)

projectAuthRouter.post(
    '/projects/:projectId/oauth/callback',
    analyticsMiddleware,
    handleOAuthCallback
)

// All OTHER project auth routes require a valid API Key for the project
// OR a valid Platform User token for project owners/admins
projectAuthRouter.use('/projects/:projectId/auth', (req, res, next) => {
    // If it has Authorization header with Bearer, it could be either API Key or JWT
    // requireApiKey handles Bearer as API Key, while authMiddleware handles it as JWT
    // We try requireApiKey first, then fallback to authMiddleware + requireProjectAccess if it fails
    next()
})

/**
 * ──────────────────────────────────────────────
 *  Core Authentication
 * ──────────────────────────────────────────────
 */

projectAuthRouter.post(
    '/projects/:projectId/auth/signup',
    requireApiKey,
    analyticsMiddleware,
    authLimiter,
    validate(registerSchema),
    projectSignup
)

projectAuthRouter.post(
    '/projects/:projectId/auth/login',
    requireApiKey,
    analyticsMiddleware,
    authLimiter,
    projectLogin
)

projectAuthRouter.post(
    '/projects/:projectId/auth/forgot-password',
    requireApiKey,
    analyticsMiddleware,
    passwordResetLimiter,
    validate(forgotPasswordSchema),
    projectForgotPassword
)

projectAuthRouter.post(
    '/projects/:projectId/auth/reset-password',
    requireApiKey,
    analyticsMiddleware,
    passwordResetLimiter,
    validate(resetPasswordSchema),
    projectResetPassword
)

projectAuthRouter.get(
    '/projects/:projectId/auth/me',
    requireApiKey,
    analyticsMiddleware,
    projectSession
)

projectAuthRouter.post(
    '/projects/:projectId/auth/users/:userId/unlock',
    requireAdminOrApiKey,
    analyticsMiddleware,
    unlockUser
)

/**
 * ──────────────────────────────────────────────
 *  Two-Factor Authentication (TOTP)
 * ──────────────────────────────────────────────
 */

projectAuthRouter.post(
    '/projects/:projectId/auth/2fa/setup',
    requireApiKey,
    analyticsMiddleware,
    setup2FA
)

projectAuthRouter.post(
    '/projects/:projectId/auth/2fa/confirm',
    requireApiKey,
    analyticsMiddleware,
    confirm2FA
)

projectAuthRouter.post(
    '/projects/:projectId/auth/2fa/disable',
    requireApiKey,
    analyticsMiddleware,
    disable2FA
)

/**
 * ──────────────────────────────────────────────
 *  Magic Link (Passwordless)
 * ──────────────────────────────────────────────
 */

projectAuthRouter.post(
    '/projects/:projectId/auth/magic-link/request',
    requireApiKey,
    analyticsMiddleware,
    authLimiter,
    requestMagicLink
)

projectAuthRouter.post(
    '/projects/:projectId/auth/magic-link/verify',
    requireApiKey,
    analyticsMiddleware,
    verifyMagicLink
)

/**
 * ──────────────────────────────────────────────
 *  Session Management & Security (Available to both API Key and Console)
 * ──────────────────────────────────────────────
 */


projectAuthRouter.get(
    '/projects/:projectId/auth/sessions',
    requireAdminOrApiKey,
    analyticsMiddleware,
    listSessions
)

projectAuthRouter.delete(
    '/projects/:projectId/auth/sessions/:sessionId',
    requireAdminOrApiKey,
    analyticsMiddleware,
    revokeSession
)

projectAuthRouter.delete(
    '/projects/:projectId/auth/sessions',
    requireAdminOrApiKey,
    analyticsMiddleware,
    revokeAllSessions
)

projectAuthRouter.post(
    '/projects/:projectId/auth/sessions/:sessionId/trust',
    requireAdminOrApiKey,
    analyticsMiddleware,
    trustSession
)

projectAuthRouter.get(
    '/projects/:projectId/auth/suspicious-activity',
    requireAdminOrApiKey,
    analyticsMiddleware,
    listSuspiciousActivity
)

projectAuthRouter.post(
    '/projects/:projectId/auth/revoke-token',
    requireAdminOrApiKey,
    analyticsMiddleware,
    revokeToken
)

export default projectAuthRouter
