import { Request, Response } from 'express'
import crypto from 'crypto'
import axios from 'axios'
import Project, { IProject } from '@/platform/models/project'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import { generateProjectAccessToken, generateProjectRefreshToken } from '@/utils/projectJwt'
import { createAuthSession } from './projectAuth.controller'
import {
  OAUTH_PROVIDER_REGISTRY,
  fetchOAuthUserData,
  OAuthUserData,
} from '@/project/services/oauth-providers/baseOAuthProvider'
import { checkRateLimit } from '@/utils/redisSession'

/**
 * Helper: get context
 */
const getProjectContext = async (projectId: string) => {
  if (!projectId) return null
  const project = await Project.findById(projectId) as IProject | null
  if (!project) return null

  const connectionManager = getConnectionManager()
  const connection = await connectionManager.getConnection(projectId, project)
  const modelFactory = getModelFactory()
  modelFactory.registerModels(connection)

  return { project, connection, modelFactory }
}

// ─── JWKS / Public Key endpoint ───────────────────────────────────────────────

/**
 * GET /api/projects/:projectId/auth/.well-known/jwks.json
 * Returns the public key set used to verify project JWTs at the edge.
 * Response is aggressively cached (1 hour) so edge workers never need to
 * contact this server for routine token verification.
 */
export const getJwks = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { project } = context

    // Derive a deterministic RSA-compatible key fingerprint from the project JWT secret.
    // In production this would be a stored RSA public key for each project.
    // Here we expose a symmetric HMAC identifier so edge consumers know which secret to use.
    const kid = crypto
      .createHash('sha256')
      .update(project.jwt_secret || 'default')
      .digest('hex')
      .slice(0, 16)

    // Set a 1-hour cache to allow edge caching (CDN / Workers can cache this endpoint)
    res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400')
    res.json({
      keys: [
        {
          kty: 'oct',          // Symmetric HMAC (upgrade to RSA for stateless edge in production)
          kid,
          alg: 'HS256',
          use: 'sig',
          // Note: actual key material is NOT returned – only the key ID.
          // Developers use this kid to identify which signing secret to use.
        },
      ],
      project_id: projectId,
      issuer: `https://auth.cloudspak.dev/projects/${projectId}`,
    })
  } catch (error) {
    console.error('JWKS error:', error)
    res.status(500).json({ error: 'Failed to retrieve JWKS' })
  }
}

// ─── Auth Usage Stats ─────────────────────────────────────────────────────────

/**
 * GET /api/projects/:projectId/auth/stats
 * Returns auth usage metrics (MAU, total users, sessions, etc.)
 * for the developer's console dashboard.
 */
export const getAuthStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { connection, modelFactory, project } = context
    const ProjectUser = modelFactory.getProjectUserModel(connection)
    const SessionModel = modelFactory.getSessionModel(connection)

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [totalUsers, activeUsers, activeSessions, newUsersThisMonth] = await Promise.all([
      ProjectUser.countDocuments(),
      ProjectUser.countDocuments({ last_login: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
      SessionModel.countDocuments({ is_revoked: { $ne: true }, expires_at: { $gt: now } }),
      ProjectUser.countDocuments({ createdAt: { $gte: startOfMonth } }),
    ])

    // Get MAU limit from project plan
    const maxMau = (project as any).plan_limits?.max_mau || 10000

    res.json({
      total_users: totalUsers,
      monthly_active_users: activeUsers,
      max_monthly_active_users: maxMau,
      mau_percentage: Math.min(100, Math.round((activeUsers / maxMau) * 100)),
      active_sessions: activeSessions,
      new_users_this_month: newUsersThisMonth,
    })
  } catch (error) {
    console.error('Auth stats error:', error)
    res.status(500).json({ error: 'Failed to retrieve auth stats' })
  }
}

// ─── List Available Providers ─────────────────────────────────────────────────

/**
 * GET /api/projects/:projectId/oauth/providers
 * Returns a list of all available OAuth providers with their enabled/configured status.
 */
export const listOAuthProviders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { connection, modelFactory } = context
    const OAuthProvider = modelFactory.getOAuthProviderModel(connection)

    // Fetch all configured providers for this project
    const configured = await OAuthProvider.find({ project_id: projectId }).lean()
    const configuredMap = new Map(configured.map((p: any) => [p.provider, p]))

    // Merge with the full registry
    const providers = Object.values(OAUTH_PROVIDER_REGISTRY).map((config) => {
      const saved = configuredMap.get(config.key)
      return {
        key: config.key,
        displayName: config.displayName,
        is_configured: !!saved,
        is_enabled: saved ? (saved as any).is_enabled : false,
        defaultScopes: config.defaultScopes,
      }
    })

    res.json({ providers })
  } catch (error) {
    console.error('List providers error:', error)
    res.status(500).json({ error: 'Failed to list OAuth providers' })
  }
}

// ─── Initiate OAuth Login ─────────────────────────────────────────────────────

/**
 * POST /api/projects/:projectId/oauth/initiate
 * Initiates OAuth flow – returns the authorization URL to redirect the user to.
 */
export const initiateOAuthLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params as { projectId: string }
    const { provider, redirectUri, targetRedirectUri } = req.body

    if (!provider || !redirectUri) {
      res.status(400).json({ error: 'provider and redirectUri are required' })
      return
    }

    // Validate against registry
    const providerConfig = OAUTH_PROVIDER_REGISTRY[provider]
    if (!providerConfig) {
      res.status(400).json({
        error: `Unknown OAuth provider: "${provider}". Supported providers: ${Object.keys(OAUTH_PROVIDER_REGISTRY).join(', ')}`,
      })
      return
    }

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { connection, modelFactory } = context
    const OAuthProvider = modelFactory.getOAuthProviderModel(connection)
    const OAuthState = modelFactory.getOAuthStateModel(connection)

    // Verify provider is configured and enabled for this project
    const savedConfig = await OAuthProvider.findOne({ provider, project_id: projectId, is_enabled: true }).lean()
    if (!savedConfig) {
      res.status(400).json({ error: `OAuth provider "${provider}" is not configured or enabled for this project.` })
      return
    }

    // Generate a cryptographically random state to prevent CSRF
    const state = crypto.randomBytes(32).toString('hex')

    // Persist state for validation during callback
    await OAuthState.create({
      state,
      provider,
      project_id: projectId,
      redirect_uri: targetRedirectUri || redirectUri,
      callback_uri: redirectUri,
      expires_at: new Date(Date.now() + 10 * 60 * 1000), // 10 min
    })

    // Build the authorization URL using the registry config
    const params = new URLSearchParams({
      client_id: (savedConfig as any).client_id,
      redirect_uri: redirectUri,
      response_type: 'code',
      state,
      scope: providerConfig.defaultScopes.join(' '),
    })

    // Apple requires response_mode=form_post
    if (provider === 'apple') {
      params.set('response_mode', 'form_post')
    }

    const authUrl = `${providerConfig.authorizeUrl}?${params.toString()}`

    res.json({ authUrl, state })
  } catch (error) {
    console.error('OAuth initiation error:', error)
    res.status(500).json({ error: 'Failed to initiate OAuth' })
  }
}

// ─── Handle OAuth Callback ────────────────────────────────────────────────────

/**
 * POST /api/projects/:projectId/oauth/callback
 * Exchanges the authorization code for tokens and upserts the user.
 */
export const handleOAuthCallback = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params as { projectId: string }
    const { code, state, provider: bodyProvider, name: appleUserName } = req.body

    if (!code || !state) {
      res.status(400).json({ error: 'Missing required parameters: code, state' })
      return
    }

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { project, connection, modelFactory } = context
    const OAuthProvider = modelFactory.getOAuthProviderModel(connection)
    const OAuthState = modelFactory.getOAuthStateModel(connection)
    const ProjectUser = modelFactory.getProjectUserModel(connection)

    // Validate state (CSRF protection)
    const oauthState = await OAuthState.findOne({ state })
    if (!oauthState) {
      res.status(400).json({ error: 'Invalid or expired state token. Please restart the OAuth flow.' })
      return
    }

    const provider = oauthState.provider || bodyProvider
    if (!provider) {
      res.status(400).json({ error: 'Could not determine OAuth provider' })
      return
    }

    const providerConfig = OAUTH_PROVIDER_REGISTRY[provider]
    if (!providerConfig) {
      res.status(400).json({ error: `Unknown provider: ${provider}` })
      return
    }

    // Fetch saved client credentials
    const savedConfig = await OAuthProvider
      .findOne({ provider, project_id: projectId })
      .select('+client_secret')
      .lean()

    if (!savedConfig) {
      res.status(400).json({ error: 'Provider configuration not found' })
      return
    }

    const sc = savedConfig as any

    // ── Exchange authorization code for access/id tokens ──
    const isFormEncoded = ['github', 'facebook', 'twitter', 'linkedin'].includes(provider)
    const tokenPayload = {
      client_id: sc.client_id,
      client_secret: sc.client_secret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: oauthState.callback_uri || oauthState.redirect_uri,
    }

    const tokenRes = await axios.post(
      providerConfig.tokenUrl,
      isFormEncoded ? new URLSearchParams(tokenPayload as any).toString() : tokenPayload,
      {
        headers: {
          'Content-Type': isFormEncoded
            ? 'application/x-www-form-urlencoded'
            : 'application/json',
          // GitHub requires Accept: application/json for JSON token response
          ...(provider === 'github' ? { Accept: 'application/json' } : {}),
        },
      }
    )

    const tokenData = tokenRes.data
    const accessToken: string = tokenData.access_token
    const idToken: string | undefined = tokenData.id_token

    // ── Fetch normalized user data via the registry ──
    let userData: OAuthUserData
    if (provider === 'apple') {
      // Apple sends user info only once in the POST body (first login)
      const appleIdTokenPayload = idToken
        ? JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString('utf8'))
        : {}
      userData = providerConfig.mapUserData(
        { ...appleIdTokenPayload, name: appleUserName },
        tokenData
      )
    } else {
      userData = await fetchOAuthUserData(provider, accessToken, tokenData, idToken, sc.client_id)
    }

    if (!userData.email) {
      res.status(400).json({
        error: `Could not retrieve email from ${providerConfig.displayName}. Ensure the "${providerConfig.defaultScopes.join(', ')}" scope is enabled.`,
      })
      return
    }

    // ── Upsert user in project DB (one atomic DB round-trip) ──
    const user = await ProjectUser.findOneAndUpdate(
      { email: userData.email.toLowerCase() },
      {
        $setOnInsert: {
          email: userData.email.toLowerCase(),
          name: userData.name,
          role: 'member',
          is_active: true,
          is_verified: true, // OAuth providers have already verified the email
          oauth_provider: provider,
          oauth_id: userData.id,
          avatar_url: userData.avatar_url,
        },
        $set: {
          last_login: new Date(),
          // Update avatar on each login in case it changed
          ...(userData.avatar_url ? { avatar_url: userData.avatar_url } : {}),
        },
      },
      { upsert: true, returnDocument: 'after', lean: true }
    )

    // Capture before cleanup
    const storedRedirectUri = oauthState.redirect_uri

    // Cleanup state document immediately (single-use)
    await OAuthState.deleteOne({ _id: oauthState._id })

    // Create session
    const SessionModel = modelFactory.getSessionModel(connection)
    const sessionLifetime = project.settings?.security?.session_lifetime_minutes || 10080
    await createAuthSession(SessionModel, (user as any)._id.toString(), req, sessionLifetime, userData.email, userData.name)

    // Issue tokens
    const accessJwt = generateProjectAccessToken(
      (user as any)._id.toString(), userData.email, (user as any).role, projectId, project.jwt_secret
    )
    const refreshJwt = generateProjectRefreshToken(
      (user as any)._id.toString(), projectId, project.jwt_secret
    )

    res.json({
      accessToken: accessJwt,
      refreshToken: refreshJwt,
      redirectUri: storedRedirectUri,
      user: {
        id: (user as any)._id,
        email: userData.email,
        name: userData.name,
        role: (user as any).role,
        avatar_url: userData.avatar_url,
        provider,
      },
    })
  } catch (error: any) {
    console.error('OAuth callback error:', error?.response?.data || error?.message)
    res.status(500).json({ error: 'Failed to handle OAuth callback' })
  }
}

// ─── Configure / Get Provider ─────────────────────────────────────────────────

/**
 * POST /api/projects/:projectId/oauth/configure
 * Add or update OAuth provider credentials for a project.
 */
export const configureOAuthProvider = async (req: Request, res: Response): Promise<void> => {
  try {
    const projectId = (req.params.projectId || req.params.id) as string
    const { provider, client_id, client_secret, is_enabled, toggle_only } = req.body

    if (!provider) {
      res.status(400).json({ error: 'provider is required' })
      return
    }

    if (!OAUTH_PROVIDER_REGISTRY[provider]) {
      res.status(400).json({
        error: `Unknown provider "${provider}". Supported: ${Object.keys(OAUTH_PROVIDER_REGISTRY).join(', ')}`,
      })
      return
    }

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { connection, modelFactory } = context
    const OAuthProvider = modelFactory.getOAuthProviderModel(connection)

    // Handle toggle only operation (frontend bypass)
    if (toggle_only || client_secret === 'REDACTED_SECRET') {
      const existingConfig = await OAuthProvider.findOne({ provider, project_id: projectId });
      if (!existingConfig) {
        res.status(400).json({ error: 'Cannot toggle a provider that has not been configured yet.' })
        return
      }

      existingConfig.is_enabled = is_enabled !== undefined ? is_enabled : existingConfig.is_enabled;

      // Only update client_id if it's sent and not the placeholder
      if (client_id && client_id !== 'NOT_SET') {
        existingConfig.client_id = client_id;
      }

      await existingConfig.save();
      res.json({ message: `OAuth provider "${provider}" status updated`, provider: existingConfig.provider })
      return
    }

    // Standard configuration (requires id and secret)
    if (!client_id || !client_secret) {
      res.status(400).json({ error: 'client_id and client_secret are required for initial configuration' })
      return
    }

    const config = await OAuthProvider.findOneAndUpdate(
      { provider, project_id: projectId },
      { provider, project_id: projectId, client_id, client_secret, is_enabled: is_enabled !== undefined ? is_enabled : true },
      { upsert: true, returnDocument: 'after' }
    )

    res.json({ message: `OAuth provider "${provider}" configured successfully`, provider: config?.provider })
  } catch (error) {
    console.error('OAuth configuration error:', error)
    res.status(500).json({ error: 'Failed to configure OAuth provider' })
  }
}

/**
 * GET /api/projects/:projectId/oauth/configure
 * Returns configuration for a specific OAuth provider (no secrets returned).
 */
export const getOAuthProviderConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const projectId = (req.params.projectId || req.params.id) as string
    const { provider } = req.query

    if (!provider) {
      res.status(400).json({ error: 'provider query parameter is required' })
      return
    }

    const context = await getProjectContext(projectId)
    if (!context) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    const { connection, modelFactory } = context
    const OAuthProvider = modelFactory.getOAuthProviderModel(connection)
    const config = await OAuthProvider.findOne({ provider, project_id: projectId })

    res.json({ config })
  } catch (error) {
    console.error('OAuth get configuration error:', error)
    res.status(500).json({ error: 'Failed to get OAuth provider configuration' })
  }
}
