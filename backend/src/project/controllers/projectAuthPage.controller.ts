import { Request, Response } from 'express'
import crypto from 'crypto'
import Project, { IProject } from '@/platform/models/project'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import { comparePlatformUserPassword, hashPlatformUserPassword } from '@/utils/hash'
import { getClientIp, parseDevice } from '@/utils/deviceDetection'
import { logProjectAction } from '@/utils/auditService'
import { dispatchAuthEvent } from '@/utils/webhookService'
import { generateProjectAccessToken, generateProjectRefreshToken } from '@/utils/projectJwt'
import { createAuthSession, checkLockout, handleFailedLogin } from './projectAuth.controller'

/**
 * Helper: get context
 */
const getProjectContext = async (projectId: string) => {
    const project = await Project.findById(projectId) as IProject | null
    if (!project) return null

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)

    return { project, connection, modelFactory }
}

/**
 * Get Hosted Page Configuration
 * GET /api/projects/:projectId/auth/hosted/config
 */
export const getHostedConfig = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params as { projectId: string }
        const context = await getProjectContext(projectId)
        if (!context) return res.status(404).json({ error: 'Project not found' })

        const { project, connection, modelFactory } = context

        // Fetch which providers are ACTUALLY configured and enabled in the OAuth collection
        const OAuthProviderModel = modelFactory.getOAuthProviderModel(connection)
        const configuredProviders = await OAuthProviderModel.find({ is_enabled: true }).select('provider')
        const configuredKeys = configuredProviders.map((p: any) => p.provider)

        const branding = project.settings?.security?.branding || {
            primary_color: '#000000',
            accent_color: '#3b82f6',
            font_family: 'Inter'
        }

        const hosted_ui = project.settings?.security?.hosted_ui || {
            enabled: false,
            show_signup: true
        }

        // Only show social buttons that are BOTH enabled in Hosted UI settings AND configured in OAuth settings
        const finalOAuthProviders: any = {}
        if (hosted_ui.oauth_enabled && hosted_ui.oauth_providers) {
            for (const provider of Object.keys(hosted_ui.oauth_providers)) {
                if (hosted_ui.oauth_providers[provider] && configuredKeys.includes(provider as any)) {
                    finalOAuthProviders[provider] = true
                }
            }
        }

        // Only return public-safe settings
        res.json({
            name: project.name,
            branding,
            hosted_ui: {
                ...hosted_ui,
                oauth_providers: finalOAuthProviders
            }
        })
    } catch (error) {
        console.error('Error getting hosted config:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Hosted Login -> Auth Code flow
 * POST /api/projects/:projectId/auth/hosted/login
 */
export const hostedLogin = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params as any
        const { email, password, redirect_uri } = req.body

        const context = await getProjectContext(projectId)
        if (!context) return res.status(404).json({ error: 'Project not found' })

        const { project, connection, modelFactory } = context
        const security = project.settings?.security

        if (!security?.hosted_ui?.enabled) {
            return res.status(403).json({ error: 'Hosted login page is disabled for this project' })
        }

        // Validate redirect URI
        if (!redirect_uri || !security.hosted_ui.allowed_redirect_urls.includes(redirect_uri)) {
            return res.status(400).json({ error: 'Invalid or disallowed redirect URI' })
        }

        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

        const user = await ProjectUserModel.findOne({ email: email.toLowerCase() })

        if (!user || !user.is_active) {
            dispatchAuthEvent(WebhookModel, 'auth.failed', { email, reason: 'user_not_found_or_inactive' }, WebhookDeliveryLogModel)
            return res.status(401).json({ error: 'Invalid email or password' })
        }

        if (!user.password_hash) {
            // User signed up via OAuth, not password-based auth
            const providers = user.oauth_providers?.map((p: any) => p.provider).join(', ') || 'an OAuth provider'
            dispatchAuthEvent(WebhookModel, 'auth.failed', { email, userId: user._id, reason: 'oauth_user_attempted_password_login' }, WebhookDeliveryLogModel)
            return res.status(401).json({ error: `This account was created with ${providers}. Please sign in using that provider instead.` })
        }

        const SuspiciousActivityModel = modelFactory.getSuspiciousActivityModel(connection)

        // Check account lockout
        const lockoutPolicy = project.settings?.security?.lockout_policy
        const lockoutCheck = checkLockout(user, lockoutPolicy)
        if (lockoutCheck.locked) {
            return res.status(423).json({ error: lockoutCheck.message })
        }

        const isMatch = await comparePlatformUserPassword(password, user.password_hash)
        if (!isMatch) {
            const result = await handleFailedLogin(
                user,
                lockoutPolicy?.max_failed_attempts || 5,
                lockoutPolicy?.lockout_duration_minutes || 15,
                SuspiciousActivityModel,
                req
            )

            dispatchAuthEvent(WebhookModel, 'auth.failed', { email, userId: user._id, reason: 'invalid_password' }, WebhookDeliveryLogModel)

            if (result.isLocked) {
                return res.status(423).json({ error: `Account locked due to too many failed attempts. Try again in ${lockoutPolicy?.lockout_duration_minutes || 15} minutes.` })
            } else {
                return res.status(401).json({ error: `Invalid email or password. You have ${result.attemptsLeft} attempts remaining.` })
            }
        }

        // Reset failed attempts on success
        if (user.failed_login_attempts > 0 || user.locked_until) {
            user.failed_login_attempts = 0
            user.locked_until = null
            await user.save()
        }

        // Create session (Interactive browser login)
        const SessionModel = modelFactory.getSessionModel(connection)
        const sessionLifetime = project.settings?.security?.session_lifetime_minutes || 10080
        const session = await createAuthSession(SessionModel, user._id.toString(), req, sessionLifetime, user.email, user.name)

        // Generate Auth Code (short-lived)
        const code = crypto.randomBytes(32).toString('hex')
        const AuthCodeModel = modelFactory.getAuthCodeModel(connection)

        await AuthCodeModel.create({
            code,
            user_id: user._id,
            redirect_uri,
            session_id: session._id,
            expires_at: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
        })

        // Audit login
        await logProjectAction(AuditLogModel, {
            actor: user._id.toString(),
            action: 'hosted_login_success',
            resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, flow: 'hosted_ui' },
            ip: getClientIp(req)
        })

        dispatchAuthEvent(WebhookModel, 'auth.login', user, WebhookDeliveryLogModel)

        res.json({ code, redirect_uri: `${redirect_uri}?code=${code}` })
    } catch (error) {
        console.error('Error in hosted login:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Hosted Signup
 * POST /api/projects/:projectId/auth/hosted/signup
 */
export const hostedSignup = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params as any
        const { email, password, name } = req.body

        const context = await getProjectContext(projectId)
        if (!context) return res.status(404).json({ error: 'Project not found' })

        const { project, connection, modelFactory } = context
        const security = project.settings?.security

        if (!security?.hosted_ui?.enabled || security?.hosted_ui?.show_signup === false) {
            return res.status(403).json({ error: 'Public signup is disabled for this project' })
        }

        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

        const exists = await ProjectUserModel.findOne({ email: email.toLowerCase() })

        if (exists) {
            return res.status(400).json({ error: 'Email already in use' })
        }

        // Hash password
        const password_hash = await hashPlatformUserPassword(password)

        const user = await ProjectUserModel.create({
            email: email.toLowerCase(),
            password_hash,
            name,
            role: 'member',
            is_active: true
        })

        // Generate tokens
        const accessToken = generateProjectAccessToken(
            user._id.toString(),
            user.email,
            user.role,
            projectId,
            project.jwt_secret
        )

        const refreshToken = generateProjectRefreshToken(
            user._id.toString(),
            projectId,
            project.jwt_secret
        )

        // Create session
        const SessionModel = modelFactory.getSessionModel(connection)
        const sessionLifetime = project.settings?.security?.session_lifetime_minutes || 10080
        await createAuthSession(SessionModel, user._id.toString(), req, sessionLifetime, user.email, user.name)

        // Audit signup
        await logProjectAction(AuditLogModel, {
            actor: user._id.toString(),
            action: 'hosted_signup_success',
            resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, flow: 'hosted_ui' },
            ip: getClientIp(req)
        })

        dispatchAuthEvent(WebhookModel, 'auth.signup', user, WebhookDeliveryLogModel)

        res.status(201).json({
            message: 'Account created successfully',
            accessToken,
            refreshToken,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        })
    } catch (error) {
        console.error('Error in hosted signup:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Exchange Auth Code for Tokens
 * POST /api/projects/:projectId/auth/hosted/exchange
 */
export const exchangeAuthCode = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params as any
        const { code } = req.body

        const context = await getProjectContext(projectId)
        if (!context) return res.status(404).json({ error: 'Project not found' })

        const { connection, modelFactory, project } = context
        const AuthCodeModel = modelFactory.getAuthCodeModel(connection)

        const authCode = await AuthCodeModel.findOne({
            code,
            is_used: false,
            expires_at: { $gt: new Date() }
        })

        if (!authCode) {
            return res.status(400).json({ error: 'Invalid or expired auth code' })
        }

        authCode.is_used = true
        await authCode.save()

        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const user = await ProjectUserModel.findById(authCode.user_id)
        if (!user) return res.status(404).json({ error: 'User not found' })

        // Retrieve or create tokens
        const SessionModel = modelFactory.getSessionModel(connection)
        let session = null

        if (authCode.session_id) {
            session = await SessionModel.findById(authCode.session_id)
        }

        if (!session) {
            // Fallback for codes without linked sessions
            const sessionLifetime = project.settings?.security?.session_lifetime_minutes || 10080
            session = await createAuthSession(SessionModel, user._id.toString(), req, sessionLifetime, user.email, user.name)
        } else {
            // Session exists, just ensure last_active is bumped
            session.last_active = new Date()
            await session.save().catch(() => { })
        }


        const accessToken = generateProjectAccessToken(
            user._id.toString(),
            user.email,
            user.role,
            projectId,
            project.jwt_secret
        )

        const refreshToken = generateProjectRefreshToken(
            user._id.toString(),
            projectId,
            project.jwt_secret
        )

        res.json({
            accessToken,
            refreshToken,
            session_id: session._id,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        })
    } catch (error) {
        console.error('Error in code exchange:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}
