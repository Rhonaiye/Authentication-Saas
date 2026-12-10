import jwt from 'jsonwebtoken'

/**
 * Project-scoped JWT utilities
 * These tokens include a `scope: 'project'` claim and `projectId`
 * to distinguish them from platform-level tokens.
 */

export interface ProjectTokenPayload {
    userId: string
    email: string
    role: string
    projectId: string
    scope: 'project'
}

interface ProjectRefreshTokenPayload {
    userId: string
    projectId: string
    scope: 'project'
}

const getJwtSecret = (projectSecret?: string): string => {
    if (projectSecret) return projectSecret
    const secret = process.env.JWT_SECRET
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is not set')
    }
    return secret
}

export const generateProjectAccessToken = (
    userId: string,
    email: string,
    role: string,
    projectId: string,
    projectSecret?: string,
    expiresIn?: string
): string => {
    const secret = getJwtSecret(projectSecret)

    const payload: ProjectTokenPayload = {
        userId,
        email,
        role,
        projectId,
        scope: 'project'
    }

    const duration = expiresIn || process.env.PROJECT_JWT_EXPIRES_IN || '24h'
    return jwt.sign(payload, secret, { expiresIn: duration } as any)
}

export const generateProjectRefreshToken = (
    userId: string,
    projectId: string,
    projectSecret?: string,
    expiresIn?: string
): string => {
    const secret = getJwtSecret(projectSecret)

    const payload: ProjectRefreshTokenPayload = {
        userId,
        projectId,
        scope: 'project'
    }

    const duration = expiresIn || process.env.PROJECT_JWT_REFRESH_EXPIRES_IN || '7d'
    return jwt.sign(payload, secret, { expiresIn: duration } as any)
}

export const verifyProjectAccessToken = (token: string, projectSecret?: string): ProjectTokenPayload => {
    const secret = getJwtSecret(projectSecret)

    try {
        const decoded = jwt.verify(token, secret) as any

        // Ensure this is a project-scoped token
        if (decoded.scope !== 'project') {
            throw new Error('Token is not a project-scoped token')
        }

        return decoded as ProjectTokenPayload
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new Error('Project access token has expired')
        }
        if (error instanceof jwt.JsonWebTokenError) {
            throw new Error('Invalid project access token')
        }
        throw error
    }
}

export const verifyProjectRefreshToken = (token: string, projectSecret?: string): ProjectRefreshTokenPayload => {
    const secret = getJwtSecret(projectSecret)

    try {
        const decoded = jwt.verify(token, secret) as any

        if (decoded.scope !== 'project') {
            throw new Error('Token is not a project-scoped refresh token')
        }

        return decoded as ProjectRefreshTokenPayload
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new Error('Project refresh token has expired')
        }
        if (error instanceof jwt.JsonWebTokenError) {
            throw new Error('Invalid project refresh token')
        }
        throw error
    }
}
