import axios from 'axios'

/**
 * Standard normalized user data returned by any OAuth provider.
 */
export interface OAuthUserData {
    id: string
    email: string
    name: string
    avatar_url?: string
    provider: string
    raw?: Record<string, any>
}

/**
 * Configuration needed to drive the OAuth2 flow for any provider.
 */
export interface OAuthProviderConfig {
    /** Human-readable key used in DB (e.g. 'github', 'discord') */
    key: string
    /** Provider display name */
    displayName: string
    /** OAuth2 Authorization URL */
    authorizeUrl: string
    /** OAuth2 Token exchange URL */
    tokenUrl: string
    /** URL to fetch authenticated user's profile */
    userInfoUrl?: string
    /** Default scopes to request */
    defaultScopes: string[]
    /**
     * Map raw userInfo API response fields to our standard OAuthUserData shape.
     * Optionally override to handle provider-specific quirks.
     */
    mapUserData: (raw: Record<string, any>, tokenData?: Record<string, any>) => OAuthUserData
}

/**
 * Registry of all supported OAuth2 / OIDC providers.
 * Adding a new provider is as simple as adding a new entry here.
 */
export const OAUTH_PROVIDER_REGISTRY: Record<string, OAuthProviderConfig> = {
    google: {
        key: 'google',
        displayName: 'Google',
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        userInfoUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
        defaultScopes: ['openid', 'email', 'profile'],
        mapUserData: (raw) => ({
            id: raw.sub,
            email: raw.email,
            name: raw.name || raw.given_name || raw.email,
            avatar_url: raw.picture,
            provider: 'google',
            raw,
        }),
    },

    github: {
        key: 'github',
        displayName: 'GitHub',
        authorizeUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        userInfoUrl: 'https://api.github.com/user',
        defaultScopes: ['user:email', 'read:user'],
        mapUserData: (raw) => ({
            id: raw.id?.toString(),
            email: raw.email,
            name: raw.name || raw.login,
            avatar_url: raw.avatar_url,
            provider: 'github',
            raw,
        }),
    },

    microsoft: {
        key: 'microsoft',
        displayName: 'Microsoft',
        authorizeUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
        tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
        userInfoUrl: 'https://graph.microsoft.com/v1.0/me',
        defaultScopes: ['openid', 'email', 'profile', 'User.Read'],
        mapUserData: (raw) => ({
            id: raw.id || raw.oid || raw.sub,
            email: raw.mail || raw.userPrincipalName || raw.email || raw.preferred_username,
            name: raw.displayName || raw.name,
            provider: 'microsoft',
            raw,
        }),
    },

    gitlab: {
        key: 'gitlab',
        displayName: 'GitLab',
        authorizeUrl: 'https://gitlab.com/oauth/authorize',
        tokenUrl: 'https://gitlab.com/oauth/token',
        userInfoUrl: 'https://gitlab.com/oauth/userinfo',
        defaultScopes: ['openid', 'email', 'profile', 'read_user'],
        mapUserData: (raw) => ({
            id: raw.sub || raw.id?.toString(),
            email: raw.email,
            name: raw.name || raw.username,
            avatar_url: raw.picture,
            provider: 'gitlab',
            raw,
        }),
    },

    discord: {
        key: 'discord',
        displayName: 'Discord',
        authorizeUrl: 'https://discord.com/api/oauth2/authorize',
        tokenUrl: 'https://discord.com/api/oauth2/token',
        userInfoUrl: 'https://discord.com/api/users/@me',
        defaultScopes: ['identify', 'email'],
        mapUserData: (raw) => ({
            id: raw.id,
            email: raw.email,
            name: raw.global_name || raw.username,
            avatar_url: raw.avatar
                ? `https://cdn.discordapp.com/avatars/${raw.id}/${raw.avatar}.png`
                : undefined,
            provider: 'discord',
            raw,
        }),
    },

    slack: {
        key: 'slack',
        displayName: 'Slack',
        authorizeUrl: 'https://slack.com/openid/connect/authorize',
        tokenUrl: 'https://slack.com/api/openid.connect.token',
        userInfoUrl: 'https://slack.com/api/openid.connect.userInfo',
        defaultScopes: ['openid', 'email', 'profile'],
        mapUserData: (raw) => ({
            id: raw.sub || raw['https://slack.com/user_id'],
            email: raw.email,
            name: raw.name || raw['https://slack.com/user_id'],
            avatar_url: raw.picture,
            provider: 'slack',
            raw,
        }),
    },

    linkedin: {
        key: 'linkedin',
        displayName: 'LinkedIn',
        authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
        tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
        userInfoUrl: 'https://api.linkedin.com/v2/userinfo',
        defaultScopes: ['openid', 'email', 'profile'],
        mapUserData: (raw) => ({
            id: raw.sub,
            email: raw.email,
            name: raw.name || `${raw.given_name || ''} ${raw.family_name || ''}`.trim(),
            avatar_url: raw.picture,
            provider: 'linkedin',
            raw,
        }),
    },

    apple: {
        key: 'apple',
        displayName: 'Apple',
        authorizeUrl: 'https://appleid.apple.com/auth/authorize',
        tokenUrl: 'https://appleid.apple.com/auth/token',
        defaultScopes: ['name', 'email'],
        // Apple returns user info only on first login via id_token / POST body
        mapUserData: (raw, tokenData) => {
            // Apple encodes user info in the id_token (JWT). Decoded payload passed as raw.
            return {
                id: raw.sub,
                email: raw.email,
                name: raw.name || raw.email?.split('@')[0] || 'Apple User',
                provider: 'apple',
                raw,
            }
        },
    },

    twitter: {
        key: 'twitter',
        displayName: 'Twitter / X',
        authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
        tokenUrl: 'https://api.twitter.com/2/oauth2/token',
        userInfoUrl: 'https://api.twitter.com/2/users/me?user.fields=id,name,username,profile_image_url,entities',
        defaultScopes: ['users.read', 'tweet.read', 'offline.access'],
        mapUserData: (raw) => {
            const user = raw.data || raw
            return {
                id: user.id,
                email: user.email || '', // Twitter OAuth2 public APIs don't return email
                name: user.name || user.username,
                avatar_url: user.profile_image_url,
                provider: 'twitter',
                raw,
            }
        },
    },

    facebook: {
        key: 'facebook',
        displayName: 'Facebook',
        authorizeUrl: 'https://www.facebook.com/v19.0/dialog/oauth',
        tokenUrl: 'https://graph.facebook.com/v19.0/oauth/access_token',
        userInfoUrl: 'https://graph.facebook.com/me?fields=id,name,email,picture',
        defaultScopes: ['email', 'public_profile'],
        mapUserData: (raw) => ({
            id: raw.id,
            email: raw.email,
            name: raw.name,
            avatar_url: raw.picture?.data?.url,
            provider: 'facebook',
            raw,
        }),
    },

    twitch: {
        key: 'twitch',
        displayName: 'Twitch',
        authorizeUrl: 'https://id.twitch.tv/oauth2/authorize',
        tokenUrl: 'https://id.twitch.tv/oauth2/token',
        userInfoUrl: 'https://api.twitch.tv/helix/users',
        defaultScopes: ['user:read:email', 'openid'],
        mapUserData: (raw) => {
            const user = raw.data?.[0] || raw
            return {
                id: user.id,
                email: user.email,
                name: user.display_name || user.login,
                avatar_url: user.profile_image_url,
                provider: 'twitch',
                raw,
            }
        },
    },
}

/**
 * Fetches normalized user data from an OAuth provider using its registered config.
 */
export const fetchOAuthUserData = async (
    providerKey: string,
    accessToken: string,
    tokenData?: Record<string, any>,
    idToken?: string,
    clientId?: string
): Promise<OAuthUserData> => {
    const config = OAUTH_PROVIDER_REGISTRY[providerKey]
    if (!config) {
        throw new Error(`Unknown OAuth provider: ${providerKey}`)
    }

    // For OIDC providers that return an id_token (Google, Microsoft, Apple, GitLab, Slack, LinkedIn)
    // decode it locally to save an extra network round-trip.
    if (idToken) {
        try {
            const payloadB64 = idToken.split('.')[1]
            const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'))
            const mapped = config.mapUserData(payload, tokenData)
            if (mapped.email && mapped.id) {
                return mapped
            }
        } catch {
            // Fall through to userinfo fetch
        }
    }

    if (!config.userInfoUrl) {
        throw new Error(`Provider ${providerKey} requires an id_token but none was provided.`)
    }

    const headers: Record<string, string> = {
        Authorization: `Bearer ${accessToken}`,
    }

    // Twitch requires Client-ID header on Helix API calls
    if (providerKey === 'twitch' && clientId) {
        headers['Client-ID'] = clientId
    }

    const response = await axios.get(config.userInfoUrl, { headers })

    // GitHub: email may be private. Fetch emails if needed.
    let rawData = response.data
    if (providerKey === 'github' && !rawData.email) {
        const emailsRes = await axios.get('https://api.github.com/user/emails', { headers })
        const primary = emailsRes.data.find((e: any) => e.primary && e.verified)
        if (primary) rawData = { ...rawData, email: primary.email }
    }

    return config.mapUserData(rawData, tokenData)
}
