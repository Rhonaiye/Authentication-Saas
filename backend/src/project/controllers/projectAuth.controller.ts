import { Request, Response } from 'express'
import crypto from 'crypto'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { hashPlatformUserPassword, comparePlatformUserPassword } from '@/utils/hash'
import {
    generateProjectAccessToken,
    generateProjectRefreshToken,
    verifyProjectAccessToken
} from '@/utils/projectJwt'
import { sendPasswordResetEmail, sendVerificationEmail } from '@/utils/emailService'
import { logPlatformAction, logProjectAction } from '@/utils/auditService'
import { dispatchAuthEvent } from '@/utils/webhookService'
import { validatePassword } from '@/utils/passwordPolicy'
import { parseDevice, getClientIp } from '@/utils/deviceDetection'
import { generateTOTPSecret, verifyTOTPToken, hashBackupCode, verifyBackupCode } from '@/utils/totpService'
import { generateMagicLinkToken, hashMagicLinkToken, sendMagicLinkEmail } from '@/utils/magicLinkService'

/**
 * Helper: get project DB connection and model factory
 */
const getProjectContext = async (projectId: string) => {
    const project = await Project.findById(projectId) as IProject | null
    if (!project) {
        return null
    }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId, project)

    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)

    return { project, connection, modelFactory }
}

/**
 * Helper: Create a session record with device intelligence
 */
export const createAuthSession = async (
    SessionModel: any,
    userId: string,
    req: Request,
    expiryMinutes: number = 10080, // 7 days
    userEmail?: string,
    userName?: string
) => {
    const userAgent = req.headers['user-agent'] || ''
    const ip = getClientIp(req)
    const device = parseDevice(userAgent, ip)

    const session = await SessionModel.create({
        user_id: userId,
        type: 'auth',
        ip,
        user_agent: userAgent,
        device_name: device.deviceName,
        device_id: device.deviceId,
        device_type: device.deviceType,
        user_email: userEmail, // Denormalize for fast UI rendering
        user_name: userName,
        last_active: new Date(),
        first_seen_at: new Date(),
        expires_at: new Date(Date.now() + expiryMinutes * 60 * 1000)
    })

    // Auto-update user's last_login
    try {
        const ProjectUserModel = SessionModel.db.model('ProjectUser')
        await ProjectUserModel.findByIdAndUpdate(userId, { last_login: new Date() })
    } catch (e) {
        console.error('Failed to update user last_login from session:', e)
    }

    return session
}

/**
 * Helper: Check account lockout
 */
export const checkLockout = (user: any, policy: any): { locked: boolean; message?: string } => {
    if (!user.locked_until) return { locked: false }
    if (new Date(user.locked_until) > new Date()) {
        const minutes = Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 60000)
        return {
            locked: true,
            message: `Account locked. Try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`
        }
    }
    return { locked: false }
}

/**
 * Helper: Handle failed login (increment attempts, lockout if threshold met)
 */
export const handleFailedLogin = async (
    user: any,
    maxAttempts: number = 5,
    lockoutMinutes: number = 15,
    SuspiciousActivityModel?: any,
    req?: Request
): Promise<{ attemptsLeft: number; isLocked: boolean }> => {
    user.failed_login_attempts = (user.failed_login_attempts || 0) + 1
    let isLocked = false
    const currentAttempts = user.failed_login_attempts

    if (currentAttempts >= maxAttempts) {
        user.locked_until = new Date(Date.now() + lockoutMinutes * 60 * 1000)
        user.failed_login_attempts = 0
        isLocked = true

        // Record suspicious activity
        if (SuspiciousActivityModel && req) {
            const ip = getClientIp(req)
            const userAgent = req.headers['user-agent'] || ''
            const device = parseDevice(userAgent, ip)
            await SuspiciousActivityModel.create({
                user_id: user._id,
                email: user.email,
                type: 'account_locked',
                ip,
                user_agent: userAgent,
                device_name: device.deviceName,
                severity: 'high',
                action_taken: 'lock_account',
                details: { reason: `${maxAttempts} failed login attempts`, lockout_minutes: lockoutMinutes }
            }).catch(() => { })
        }
    }

    await user.save()
    return {
        attemptsLeft: Math.max(0, maxAttempts - currentAttempts),
        isLocked
    }
}

/**
 * Helper: Check IP allowlist
 */
const checkIpAllowlist = (ip: string, allowlist: string[] | undefined): boolean => {
    if (!allowlist || allowlist.length === 0) return true
    return allowlist.some(allowed => {
        if (allowed.includes('/')) {
            // CIDR support (basic)
            return ip.startsWith(allowed.split('/')[0].split('.').slice(0, 3).join('.'))
        }
        return ip === allowed
    })
}

// ─────────────────────────────────────────────────────────────
// SIGN UP
// ─────────────────────────────────────────────────────────────

/**
 * Sign up a new project user
 * POST /api/projects/:projectId/auth/signup
 */
export const projectSignup = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const { name, email, password, phone, role } = req.body

        if (!name || !email || !password) {
            res.status(400).json({ error: 'Missing required fields: name, email, password' })
            return
        }

        const context = await getProjectContext(projectId as string)
        if (!context) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)

        // Enforce password policy
        const passwordPolicy = context.project.settings?.security?.password_policy
        const policyResult = validatePassword(password, passwordPolicy)
        if (!policyResult.valid) {
            res.status(400).json({
                error: 'Password does not meet security requirements',
                details: policyResult.errors
            })
            return
        }

        // Check IP allowlist
        const ip = getClientIp(req)
        if (!checkIpAllowlist(ip, context.project.settings?.security?.ip_allowlist)) {
            res.status(403).json({ error: 'Access denied from this IP address' })
            return
        }

        // Check if email already exists
        const existingUser = await ProjectUserModel.findOne({ email: email.toLowerCase() })
        if (existingUser) {
            res.status(400).json({ error: 'User with this email already exists in this project' })
            return
        }

        const password_hash = await hashPlatformUserPassword(password)
        const allowedRoles = ['member', 'viewer', 'editor']
        const userRole = role && allowedRoles.includes(role) ? role : 'member'

        const newUser = new ProjectUserModel({
            name,
            email: email.toLowerCase(),
            phone: phone || null,
            password_hash,
            role: userRole,
            is_active: true,
            is_verified: false,
            metadata: {}
        })

        await newUser.save()

        // Generate tokens
        const accessToken = generateProjectAccessToken(
            newUser._id, newUser.email, newUser.role, projectId as string, context.project.jwt_secret
        )
        const refreshToken = generateProjectRefreshToken(
            newUser._id, projectId as string, context.project.jwt_secret
        )

        // Create session with device tracking
        const SessionModel = modelFactory.getSessionModel(connection)
        const sessionLifetime = context.project.settings?.security?.session_lifetime_minutes || 10080
        await createAuthSession(SessionModel, newUser._id.toString(), req, sessionLifetime, newUser.email, newUser.name)

        // Send verification email
        const triggers = context.project.settings?.notifications?.enabled_triggers || []
        const resendKey = context.project.settings?.notifications?.resend_api_key
        if (triggers.includes('New User Signup') && resendKey) {
            try {
                await sendVerificationEmail(newUser.email, crypto.randomBytes(32).toString('hex'), resendKey)
            } catch (emailError) {
                console.error('Failed to send project signup email:', emailError)
            }
        }

        // Audit logging
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

        await logProjectAction(AuditLogModel, {
            actor: newUser._id.toString(),
            action: 'user_signup',
            resource: 'ProjectUser',
            resourceId: newUser._id.toString(),
            details: { email: newUser.email, role: newUser.role, projectId },
            ip
        })

        dispatchAuthEvent(WebhookModel, 'auth.signup', newUser, WebhookDeliveryLogModel)

        res.status(201).json({
            message: 'User registered successfully',
            accessToken,
            refreshToken,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                is_verified: newUser.is_verified,
                two_factor_enabled: false
            }
        })
    } catch (error) {
        console.error('Error in project signup:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// LOGIN (with lockout + 2FA + device tracking + IP check)
// ─────────────────────────────────────────────────────────────

/**
 * Login a project user
 * POST /api/projects/:projectId/auth/login
 */
export const projectLogin = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const { email, password, otp, backup_code } = req.body

        if (!email || !password) {
            res.status(400).json({ error: 'Missing required fields: email, password' })
            return
        }

        const context = await getProjectContext(projectId as string)
        if (!context) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        const SessionModel = modelFactory.getSessionModel(connection)
        const SuspiciousActivityModel = modelFactory.getSuspiciousActivityModel(connection)
        const ip = getClientIp(req)

        // Check IP allowlist
        if (!checkIpAllowlist(ip, context.project.settings?.security?.ip_allowlist)) {
            res.status(403).json({ error: 'Access denied from this IP address' })
            return
        }

        // Find user
        const user = await ProjectUserModel.findOne({ email: email.toLowerCase(), is_active: true })

        if (!user) {
            await logProjectAction(AuditLogModel, {
                actor: 'anonymous', action: 'user_login_failed', resource: 'ProjectUser',
                details: { email, projectId, reason: 'user_not_found' }, ip
            })
            dispatchAuthEvent(WebhookModel, 'auth.failed', { email, reason: 'user_not_found' }, WebhookDeliveryLogModel)
            res.status(401).json({ error: 'Invalid email or password' })
            return
        }

        // Check account lockout
        const lockoutPolicy = context.project.settings?.security?.lockout_policy
        const lockoutCheck = checkLockout(user, lockoutPolicy)
        if (lockoutCheck.locked) {
            res.status(423).json({ error: lockoutCheck.message })
            return
        }

        // Verify password
        if (!user.password_hash) {
            const result = await handleFailedLogin(
                user,
                lockoutPolicy?.max_failed_attempts || 5,
                lockoutPolicy?.lockout_duration_minutes || 15,
                SuspiciousActivityModel,
                req
            )

            if (result.isLocked) {
                res.status(423).json({ error: `Account locked due to too many failed attempts. Try again in ${lockoutPolicy?.lockout_duration_minutes || 15} minutes.` })
            } else {
                res.status(401).json({ error: `This account has no password set. Please use social login or request a password reset. You have ${result.attemptsLeft} attempts remaining.` })
            }
            return
        }
        const isPasswordValid = await comparePlatformUserPassword(password, user.password_hash)

        if (!isPasswordValid) {
            const result = await handleFailedLogin(
                user,
                lockoutPolicy?.max_failed_attempts || 5,
                lockoutPolicy?.lockout_duration_minutes || 15,
                SuspiciousActivityModel,
                req
            )

            await logProjectAction(AuditLogModel, {
                actor: user._id.toString(), action: 'user_login_failed', resource: 'ProjectUser',
                resourceId: user._id.toString(),
                details: { email, projectId, reason: 'invalid_password', attempts: user.failed_login_attempts },
                ip
            })
            dispatchAuthEvent(WebhookModel, 'auth.failed', { email, userId: user._id, reason: 'invalid_password' }, WebhookDeliveryLogModel)

            if (result.isLocked) {
                res.status(423).json({ error: `Account locked due to too many failed attempts. Try again in ${lockoutPolicy?.lockout_duration_minutes || 15} minutes.` })
            } else {
                res.status(401).json({ error: `Invalid email or password. You have ${result.attemptsLeft} attempts remaining.` })
            }
            return
        }

        // Password is valid — reset failed attempts
        if (user.failed_login_attempts > 0) {
            user.failed_login_attempts = 0
            user.locked_until = null
        }

        // ─── 2FA CHECK ───
        if (user.two_factor_enabled) {
            // If no OTP provided, signal that 2FA is required
            if (!otp && !backup_code) {
                // Generate a temporary token for the 2FA step
                const tempToken = generateProjectAccessToken(
                    user._id, user.email, user.role, projectId as string,
                    context.project.jwt_secret, '5m' // short-lived
                )

                res.json({
                    requiresOtp: true,
                    tempToken,
                    message: 'Two-factor authentication required'
                })
                return
            }

            // Verify OTP or backup code
            let otpValid = false
            if (backup_code) {
                const backupIdx = (user.two_factor_backup_codes || []).findIndex(
                    (hash: string) => {
                        try { return verifyBackupCode(backup_code, hash) }
                        catch { return false }
                    }
                )
                if (backupIdx !== -1) {
                    user.two_factor_backup_codes.splice(backupIdx, 1)
                    otpValid = true
                }
            } else if (otp) {
                otpValid = verifyTOTPToken(otp, user.two_factor_secret)
            }

            if (!otpValid) {
                res.status(401).json({ error: 'Invalid verification code' })
                return
            }
        }

        // ─── Generate final tokens ───
        const accessToken = generateProjectAccessToken(
            user._id, user.email, user.role, projectId as string, context.project.jwt_secret
        )
        const refreshToken = generateProjectRefreshToken(
            user._id, projectId as string, context.project.jwt_secret
        )

        // Update last login
        user.last_login = new Date()
        await user.save()

        // Create session with device intelligence
        const sessionLifetime = context.project.settings?.security?.session_lifetime_minutes || 10080
        const session = await createAuthSession(SessionModel, user._id.toString(), req, sessionLifetime, user.email, user.name)

        // Enforce max sessions per user
        const maxSessions = context.project.settings?.security?.max_sessions_per_user || 5
        const activeSessions = await SessionModel.find({
            user_id: user._id,
            is_revoked: { $ne: true },
            expires_at: { $gt: new Date() }
        }).sort({ last_active: 1 })

        if (activeSessions.length > maxSessions) {
            const excess = activeSessions.slice(0, activeSessions.length - maxSessions)
            for (const s of excess) {
                s.is_revoked = true
                await s.save()
            }
        }

        // Suspicious activity: detect new device
        const existingDeviceSession = await SessionModel.findOne({
            user_id: user._id,
            device_id: session.device_id,
            _id: { $ne: session._id }
        })
        if (!existingDeviceSession) {
            const userAgent = req.headers['user-agent'] || ''
            const device = parseDevice(userAgent, ip)
            await SuspiciousActivityModel.create({
                user_id: user._id,
                email: user.email,
                type: 'new_device_login',
                ip,
                user_agent: userAgent,
                device_name: device.deviceName,
                severity: 'low',
                action_taken: 'alert',
                details: { device_id: session.device_id }
            }).catch(() => { })
        }

        // Audit logging
        // PERFORMANCE: Background tasks (don't await)
        logPlatformAction({
            actor: user._id.toString(), action: 'project_user_login', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId, device: session.device_name }, ip
        }).catch(() => { })

        logProjectAction(AuditLogModel, {
            actor: user._id.toString(), action: 'user_login', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId, device: session.device_name }, ip
        }).catch(() => { })

        dispatchAuthEvent(WebhookModel, 'auth.login', user, WebhookDeliveryLogModel)

        res.json({
            message: 'Login successful',
            accessToken,
            refreshToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_verified: user.is_verified,
                two_factor_enabled: user.two_factor_enabled || false
            },
            session: {
                id: session._id,
                device: session.device_name,
                ip: session.ip
            }
        })
    } catch (error) {
        console.error('Error in project login:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// 2FA MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * Setup 2FA for a project user
 * POST /api/projects/:projectId/auth/2fa/setup
 */
export const setup2FA = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const user = await ProjectUserModel.findById(userId)

        if (!user) { res.status(404).json({ error: 'User not found' }); return }
        if (user.two_factor_enabled) {
            res.status(400).json({ error: '2FA is already enabled' })
            return
        }

        const setupResult = await generateTOTPSecret(user.email, context.project.name || 'CloudSpak')

        // Store temporarily (will be committed on confirm)
        const SessionModel = modelFactory.getSessionModel(connection)
        await SessionModel.create({
            user_id: userId,
            type: '2fa_setup',
            data: {
                secret: setupResult.secret,
                backupCodes: setupResult.backupCodes.map(c => hashBackupCode(c))
            },
            expires_at: new Date(Date.now() + 10 * 60 * 1000) // 10 min
        })

        res.json({
            qrCode: setupResult.qrCode,
            secret: setupResult.secret,
            backupCodes: setupResult.backupCodes,
            manualEntryKey: setupResult.manualEntryKey
        })
    } catch (error) {
        console.error('Error in 2FA setup:', error)
        res.status(500).json({ error: 'Failed to setup 2FA' })
    }
}

/**
 * Confirm 2FA setup with OTP
 * POST /api/projects/:projectId/auth/2fa/confirm
 */
export const confirm2FA = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { token } = req.body
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }
        if (!token) { res.status(400).json({ error: 'OTP token required' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SessionModel = modelFactory.getSessionModel(connection)
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)

        // Find setup session
        const setupSession = await SessionModel.findOne({
            user_id: userId,
            type: '2fa_setup',
            expires_at: { $gt: new Date() }
        }).sort({ createdAt: -1 })

        if (!setupSession) {
            res.status(400).json({ error: 'No 2FA setup in progress. Please start setup again.' })
            return
        }

        // Verify OTP against temporary secret
        const isValid = verifyTOTPToken(token, setupSession.data.secret)
        if (!isValid) {
            res.status(400).json({ error: 'Invalid OTP. Please try again.' })
            return
        }

        // Enable 2FA on user
        await ProjectUserModel.findByIdAndUpdate(userId, {
            two_factor_enabled: true,
            two_factor_secret: setupSession.data.secret,
            two_factor_backup_codes: setupSession.data.backupCodes
        })

        // Clean up setup session
        await SessionModel.deleteMany({ user_id: userId, type: '2fa_setup' })

        // Dispatch webhook
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        dispatchAuthEvent(WebhookModel, 'auth.2fa_enabled', { userId, email: setupSession.data?.email }, WebhookDeliveryLogModel)

        res.json({ message: '2FA enabled successfully' })
    } catch (error) {
        console.error('Error confirming 2FA:', error)
        res.status(500).json({ error: 'Failed to confirm 2FA' })
    }
}

/**
 * Disable 2FA
 * POST /api/projects/:projectId/auth/2fa/disable
 */
export const disable2FA = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { password } = req.body
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }
        if (!password) { res.status(400).json({ error: 'Password required to disable 2FA' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const user = await ProjectUserModel.findById(userId)

        if (!user) { res.status(404).json({ error: 'User not found' }); return }

        const isPasswordValid = await comparePlatformUserPassword(password, user.password_hash)
        if (!isPasswordValid) {
            res.status(401).json({ error: 'Invalid password' })
            return
        }

        await ProjectUserModel.findByIdAndUpdate(userId, {
            two_factor_enabled: false,
            two_factor_secret: null,
            two_factor_backup_codes: []
        }, { returnDocument: 'after' })

        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        dispatchAuthEvent(WebhookModel, 'auth.2fa_disabled', { userId, email: user.email }, WebhookDeliveryLogModel)

        res.json({ message: '2FA disabled successfully' })
    } catch (error) {
        console.error('Error disabling 2FA:', error)
        res.status(500).json({ error: 'Failed to disable 2FA' })
    }
}

// ─────────────────────────────────────────────────────────────
// MAGIC LINK (PASSWORDLESS AUTH)
// ─────────────────────────────────────────────────────────────

/**
 * Request magic link
 * POST /api/projects/:projectId/auth/magic-link/request
 */
export const requestMagicLink = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { email } = req.body

        if (!email) { res.status(400).json({ error: 'Email is required' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) {
            res.json({ message: 'If this email exists, a magic link has been sent.' })
            return
        }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const MagicLinkTokenModel = modelFactory.getMagicLinkTokenModel(connection)

        const user = await ProjectUserModel.findOne({ email: email.toLowerCase(), is_active: true })
        if (!user) {
            res.json({ message: 'If this email exists, a magic link has been sent.' })
            return
        }

        // Generate token
        const { token, tokenHash } = generateMagicLinkToken()

        await MagicLinkTokenModel.create({
            email: email.toLowerCase(),
            token_hash: tokenHash,
            expires_at: new Date(Date.now() + 15 * 60 * 1000) // 15 min
        })

        // Send email
        const resendKey = context.project.settings?.notifications?.resend_api_key
        await sendMagicLinkEmail(
            email, token, projectId as string,
            context.project.name || 'CloudSpak', resendKey
        ).catch(err => console.error('Magic link email failed:', err))

        res.json({ message: 'If this email exists, a magic link has been sent.' })
    } catch (error) {
        console.error('Error requesting magic link:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Verify magic link and login
 * POST /api/projects/:projectId/auth/magic-link/verify
 */
export const verifyMagicLink = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { token } = req.body

        if (!token) { res.status(400).json({ error: 'Token is required' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(400).json({ error: 'Invalid or expired link' }); return }

        const { connection, modelFactory } = context
        const MagicLinkTokenModel = modelFactory.getMagicLinkTokenModel(connection)
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)

        const tokenHash = hashMagicLinkToken(token)
        const magicLinkRecord = await MagicLinkTokenModel.findOne({
            token_hash: tokenHash,
            used: false,
            expires_at: { $gt: new Date() }
        })

        if (!magicLinkRecord) {
            res.status(400).json({ error: 'Invalid or expired magic link' })
            return
        }

        // Mark as used
        magicLinkRecord.used = true
        magicLinkRecord.used_at = new Date()
        await magicLinkRecord.save()

        const user = await ProjectUserModel.findOne({ email: magicLinkRecord.email, is_active: true })
        if (!user) {
            res.status(400).json({ error: 'User not found' })
            return
        }

        // Generate tokens
        const accessToken = generateProjectAccessToken(
            user._id, user.email, user.role, projectId as string, context.project.jwt_secret
        )
        const refreshToken = generateProjectRefreshToken(
            user._id, projectId as string, context.project.jwt_secret
        )

        user.last_login = new Date()
        await user.save()

        // Create session
        const SessionModel = modelFactory.getSessionModel(connection)
        await createAuthSession(SessionModel, user._id.toString(), req, undefined, user.email, user.name)

        // Audit
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        await logProjectAction(AuditLogModel, {
            actor: user._id.toString(), action: 'magic_link_login', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId }, ip: getClientIp(req)
        })

        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        dispatchAuthEvent(WebhookModel, 'auth.magic_link_login', user, WebhookDeliveryLogModel)

        res.json({
            message: 'Login successful',
            accessToken,
            refreshToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_verified: user.is_verified,
                two_factor_enabled: user.two_factor_enabled || false
            }
        })
    } catch (error) {
        console.error('Error verifying magic link:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// SESSION MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * List active sessions for the authenticated user
 * GET /api/projects/:projectId/auth/sessions
 */
export const listSessions = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SessionModel = modelFactory.getSessionModel(connection)
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)

        // If it's a platform user (admin), they can see all sessions for the project
        const isPlatformUser = !!(req as any).user?.userId

        let sessions
        if (isPlatformUser) {
            sessions = await SessionModel.find({
                type: 'auth',
                is_revoked: { $ne: true },
                expires_at: { $gt: new Date() }
            }).sort({ last_active: -1 })

            // Populate user emails for admin view
            const userIds = (sessions || []).map((s: any) => s.user_id)
            const users = await ProjectUserModel.find({ _id: { $in: userIds } }).select('email name')
            const userMap = (users || []).reduce((acc: any, u: any) => {
                acc[u._id.toString()] = u
                return acc
            }, {})

            sessions = (sessions || []).map((s: any) => ({
                ...s.toObject(),
                user_email: userMap[s.user_id.toString()]?.email,
                user_name: userMap[s.user_id.toString()]?.name
            }))
        } else {
            sessions = await SessionModel.find({
                user_id: userId,
                type: 'auth',
                is_revoked: { $ne: true },
                expires_at: { $gt: new Date() }
            }).select('-refresh_token_hash -data').sort({ last_active: -1 })
        }

        res.json({ sessions })
    } catch (error) {
        console.error('Error listing sessions:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Revoke a specific session
 * DELETE /api/projects/:projectId/auth/sessions/:sessionId
 */
export const revokeSession = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId, sessionId } = req.params
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SessionModel = modelFactory.getSessionModel(connection)

        const isPlatformUser = !!(req as any).user?.userId
        const session = await SessionModel.findOne({ _id: sessionId })

        if (!session) { res.status(404).json({ error: 'Session not found' }); return }
        if (!isPlatformUser && session.user_id.toString() !== userId.toString()) {
            res.status(403).json({ error: 'Forbidden' })
            return
        }

        session.is_revoked = true
        await session.save()

        // Audit
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        await logProjectAction(AuditLogModel, {
            actor: userId, action: 'session_revoked', resource: 'Session',
            resourceId: sessionId as string,
            details: { device: session.device_name }, ip: getClientIp(req)
        })

        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        dispatchAuthEvent(WebhookModel, 'auth.session.revoked', { userId, sessionId, device: session.device_name }, WebhookDeliveryLogModel)

        res.json({ message: 'Session revoked successfully' })
    } catch (error) {
        console.error('Error revoking session:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Revoke all sessions (logout everywhere)
 * DELETE /api/projects/:projectId/auth/sessions
 */
export const revokeAllSessions = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SessionModel = modelFactory.getSessionModel(connection)

        const result = await SessionModel.updateMany(
            { user_id: userId, is_revoked: { $ne: true } },
            { is_revoked: true }
        )

        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)
        dispatchAuthEvent(WebhookModel, 'auth.sessions.revoked_all', { userId, count: result.modifiedCount }, WebhookDeliveryLogModel)

        res.json({ message: `${result.modifiedCount} session(s) revoked` })
    } catch (error) {
        console.error('Error revoking all sessions:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Trust a device/session
 * POST /api/projects/:projectId/auth/sessions/:sessionId/trust
 */
export const trustSession = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId, sessionId } = req.params
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SessionModel = modelFactory.getSessionModel(connection)

        const isPlatformUser = !!(req as any).user?.userId
        const session = await SessionModel.findOne({ _id: sessionId })

        if (!session) { res.status(404).json({ error: 'Session not found' }); return }
        if (!isPlatformUser && session.user_id.toString() !== userId.toString()) {
            res.status(403).json({ error: 'Forbidden' })
            return
        }

        session.is_trusted = true
        await session.save()

        // Audit if admin
        if (isPlatformUser) {
            const AuditLogModel = modelFactory.getAuditLogModel(connection)
            await logProjectAction(AuditLogModel, {
                actor: userId, action: 'session_trusted', resource: 'Session',
                resourceId: sessionId as string,
                details: { device: session.device_name }, ip: getClientIp(req)
            })
        }

        res.json({ message: 'Device marked as trusted', session })
    } catch (error) {
        console.error('Error trusting session:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// SUSPICIOUS ACTIVITY
// ─────────────────────────────────────────────────────────────

/**
 * List suspicious activity for the project
 * GET /api/projects/:projectId/auth/suspicious-activity
 */
export const listSuspiciousActivity = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const SuspiciousActivityModel = modelFactory.getSuspiciousActivityModel(connection)

        const page = parseInt(req.query.page as string) || 1
        const limit = parseInt(req.query.limit as string) || 50
        const skip = (page - 1) * limit

        const activities = await SuspiciousActivityModel.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        const total = await SuspiciousActivityModel.countDocuments()

        res.json({ activities, total, page, limit })
    } catch (error) {
        console.error('Error listing suspicious activity:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Unlock a project user account
 * POST /api/projects/:projectId/auth/users/:userId/unlock
 */
export const unlockUser = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId, userId } = req.params

        const context = await getProjectContext(projectId as string)
        if (!context) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const user = await ProjectUserModel.findById(userId)
        if (!user) {
            res.status(404).json({ error: 'User not found' })
            return
        }

        user.failed_login_attempts = 0
        user.locked_until = null
        await user.save()

        // Mark associated locked account alerts as resolved
        const SuspiciousActivityModel = modelFactory.getSuspiciousActivityModel(connection)
        await SuspiciousActivityModel.updateMany(
            { user_id: userId, type: 'account_locked', resolved: false },
            {
                resolved: true,
                resolved_at: new Date(),
                resolved_by: (req as any).user?.userId || 'system'
            }
        )


        await logProjectAction(AuditLogModel, {
            actor: (req as any).user?.userId || 'system',
            action: 'user_unlock',
            resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId },
            ip: getClientIp(req)
        })

        res.json({ message: 'User account unlocked successfully' })
    } catch (error) {
        console.error('Error unlocking user:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// PASSWORD MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * Request password reset for a project user
 * POST /api/projects/:projectId/auth/forgot-password
 */
export const projectForgotPassword = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const { email } = req.body

        if (!email) { res.status(400).json({ error: 'Email is required' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) {
            res.json({ message: 'If this email exists, a password reset link has been sent.' })
            return
        }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

        const user = await ProjectUserModel.findOne({ email: email.toLowerCase() })

        if (!user) {
            res.json({ message: 'If this email exists, a password reset link has been sent.' })
            return
        }

        const resetToken = crypto.randomBytes(32).toString('hex')
        user.password_reset_token = resetToken
        user.password_reset_expires_at = new Date(Date.now() + 60 * 60 * 1000)
        await user.save()

        await logPlatformAction({
            actor: user._id.toString(), action: 'project_user_password_reset', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId, type: 'request' }, ip: req.ip
        })
        await logProjectAction(AuditLogModel, {
            actor: user._id.toString(), action: 'password_reset_requested', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId }, ip: req.ip
        })
        dispatchAuthEvent(WebhookModel, 'auth.password_reset_requested', user, WebhookDeliveryLogModel)

        try {
            await sendPasswordResetEmail(email, resetToken, context.project.settings?.notifications?.resend_api_key)
        } catch { console.error('Failed to send password reset email') }

        res.json({ message: 'If this email exists, a password reset link has been sent.' })
    } catch (error) {
        console.error('Error in project forgot-password:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

/**
 * Reset password for a project user
 * POST /api/projects/:projectId/auth/reset-password
 */
export const projectResetPassword = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const { token, newPassword } = req.body

        if (!token || !newPassword) {
            res.status(400).json({ error: 'Token and new password are required' })
            return
        }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(400).json({ error: 'Invalid or expired reset token' }); return }

        const { connection, modelFactory } = context
        const ProjectUserModel = modelFactory.getProjectUserModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)
        const WebhookModel = modelFactory.getWebhookModel(connection)
        const WebhookDeliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

        // Enforce password policy
        const passwordPolicy = context.project.settings?.security?.password_policy
        const policyResult = validatePassword(newPassword, passwordPolicy)
        if (!policyResult.valid) {
            res.status(400).json({
                error: 'Password does not meet security requirements',
                details: policyResult.errors
            })
            return
        }

        const user = await ProjectUserModel.findOne({ password_reset_token: token })
        if (!user) { res.status(400).json({ error: 'Invalid or expired reset token' }); return }
        if (!user.password_reset_expires_at || user.password_reset_expires_at < new Date()) {
            res.status(400).json({ error: 'Reset token has expired' })
            return
        }

        user.password_hash = await hashPlatformUserPassword(newPassword)
        user.password_reset_token = null
        user.password_reset_expires_at = null
        user.failed_login_attempts = 0
        user.locked_until = null
        await user.save()

        // Revoke all sessions on password change
        const SessionModel = modelFactory.getSessionModel(connection)
        await SessionModel.updateMany(
            { user_id: user._id, is_revoked: { $ne: true } },
            { is_revoked: true }
        )

        await logPlatformAction({
            actor: user._id.toString(), action: 'project_user_password_reset', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId, type: 'confirm' }, ip: req.ip
        })
        await logProjectAction(AuditLogModel, {
            actor: user._id.toString(), action: 'password_reset', resource: 'ProjectUser',
            resourceId: user._id.toString(),
            details: { email: user.email, projectId }, ip: req.ip
        })
        dispatchAuthEvent(WebhookModel, 'auth.password_reset', user, WebhookDeliveryLogModel)

        res.json({ message: 'Password reset successfully. All sessions have been revoked.' })
    } catch (error) {
        console.error('Error in project reset-password:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// SESSION INTROSPECTION
// ─────────────────────────────────────────────────────────────

/**
 * Get current session user from token (Identity Introspection)
 * GET /api/projects/:projectId/auth/me
 */
export const projectSession = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: 'Unauthorized: Missing or malformed token' })
            return
        }

        const token = authHeader.split(' ')[1]
        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        try {
            const decoded = verifyProjectAccessToken(token, context.project.jwt_secret)
            const { connection, modelFactory } = context
            const ProjectUserModel = modelFactory.getProjectUserModel(connection)
            const user = await ProjectUserModel.findById(decoded.userId).select('-password_hash -two_factor_secret -two_factor_backup_codes')

            if (!user) { res.status(404).json({ error: 'User not found in system' }); return }
            if (!user.is_active) { res.status(403).json({ error: 'Account suspended' }); return }

            res.json({
                user: {
                    id: user._id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    is_verified: user.is_verified,
                    two_factor_enabled: user.two_factor_enabled || false,
                    metadata: user.metadata || {}
                }
            })
        } catch (err: any) {
            res.status(401).json({ error: 'Token verification failed', details: err.message })
        }
    } catch (error) {
        console.error('Session introspection error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}

// ─────────────────────────────────────────────────────────────
// TOKEN REVOCATION
// ─────────────────────────────────────────────────────────────

/**
 * Revoke a specific token
 * POST /api/projects/:projectId/auth/revoke-token
 */
export const revokeToken = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params
        const { token: tokenToRevoke, reason } = req.body
        const userId = (req as any).projectUser?.userId || (req as any).user?.userId

        if (!tokenToRevoke) { res.status(400).json({ error: 'Token is required' }); return }

        const context = await getProjectContext(projectId as string)
        if (!context) { res.status(404).json({ error: 'Project not found' }); return }

        const { connection, modelFactory } = context
        const TokenRevocationListModel = modelFactory.getTokenRevocationListModel(connection)

        const tokenHash = crypto.createHash('sha256').update(tokenToRevoke).digest('hex')

        await TokenRevocationListModel.create({
            token_hash: tokenHash,
            user_id: userId,
            reason: reason || 'manual_revoke',
            revoked_by: userId || 'system',
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // TTL 7 days
        })

        res.json({ message: 'Token revoked successfully' })
    } catch (error) {
        console.error('Error revoking token:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}
