import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { verifyProjectAccessToken, ProjectTokenPayload } from '@/utils/projectJwt'
import { verifyAccessToken } from '@/utils/jwt'
import Project from '@/platform/models/project'
import PlatformUser from '@/platform/models/platformUser'
import { validateApiKey } from '@/core/apiKeyManager'

/**
 * Extended request type for project-level authentication.
 * `projectUser` contains the decoded project JWT payload.
 * `project` contains the dynamic project database connection or details.
 */
export interface ProjectAuthRequest extends Request {
    projectUser?: ProjectTokenPayload
    project?: any // Type as IProject when available
    user?: {
        userId: string
        email: string
        role: string
    }
}

/**
 * Middleware that verifies project-level JWT tokens.
 */
export const projectAuthMiddleware = async (
    req: ProjectAuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization
        if (!authHeader) {
            res.status(401).json({ error: 'Missing authorization header' })
            return
        }

        const parts = authHeader.split(' ')
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            res.status(401).json({ error: 'Invalid authorization header format' })
            return
        }

        const token = parts[1]

        // Peek at the projectId in the token without verifying yet
        const decodedUnsafe = jwt.decode(token) as any
        if (!decodedUnsafe || !decodedUnsafe.projectId) {
            res.status(401).json({ error: 'Invalid project token structure' })
            return
        }

        // Fetch project to get its specific secret
        const project = await Project.findById(decodedUnsafe.projectId)
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        // Verify with project secret
        const decoded = verifyProjectAccessToken(token, project.jwt_secret)

        // Validate that the projectId in the token matches the route param (if present)
        const routeProjectId = req.params.projectId || req.params.id
        if (routeProjectId && decoded.projectId !== routeProjectId) {
            res.status(403).json({ error: 'Token does not match this project' })
            return
        }

        // Attach info
        req.project = project
        req.projectUser = decoded
        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            role: decoded.role
        }

        next()
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Authentication failed'
        res.status(401).json({ error: message })
    }
}

/**
 * Combined authentication middleware that handles:
 * 1. Project-scoped JWTs (e.g., for end-users of a specific project)
 * 2. Platform-scoped JWTs (e.g., for project owners/admins)
 * 3. API Keys (for server-to-server or external access)
 */
export const dualAuthMiddleware = async (
    req: ProjectAuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization
        const token = (authHeader && authHeader.startsWith('Bearer ')) ? authHeader.split(' ')[1] : undefined
        const queryApiKey = req.query.apiKey as string
        const headerApiKey = req.headers['x-api-key'] as string
        const apiKeyLookup = queryApiKey || headerApiKey || token

        // 1. Try project-scoped token first
        if (token) {
            try {
                const decodedUnsafe = jwt.decode(token) as any
                if (decodedUnsafe && decodedUnsafe.scope === 'project' && decodedUnsafe.projectId) {
                    const project = await Project.findById(decodedUnsafe.projectId)
                    if (project) {
                        const decoded = verifyProjectAccessToken(token, project.jwt_secret)

                        const routeProjectId = req.params.projectId || req.params.id
                        if (routeProjectId && decoded.projectId !== routeProjectId) {
                            res.status(403).json({ error: 'Token does not match this project' })
                            return
                        }

                        req.project = project
                        req.projectUser = decoded
                        req.user = {
                            userId: decoded.userId,
                            email: decoded.email,
                            role: decoded.role
                        }

                        next()
                        return
                    }
                }
            } catch (e) {
                // Not a valid project token, fall through
            }
        }

        // Helper to resolve project and check platform-level access
        const resolveProjectAndCheckAccess = async (userId: string, userRole: string, email?: string) => {
            const routeProjectId = req.params.projectId || req.params.id
            if (!routeProjectId) return true // No project in route, proceed

            const project = await Project.findById(routeProjectId)
            if (!project) {
                res.status(404).json({ error: 'Project not found' })
                return false
            }

            // Platform admins or project owners can access
            const isOwner = project.owner.toString() === userId
            const isAdmin = userRole === 'admin'

            if (!isOwner && !isAdmin) {
                res.status(403).json({ error: 'Access denied' })
                return false
            }

            req.project = project
            req.user = {
                userId,
                email: email || '',
                role: (isOwner || isAdmin) ? 'admin' : userRole
            }
            return true
        }

        // 2. Fall back to platform-scoped token
        if (token) {
            try {
                const decoded = verifyAccessToken(token)
                if (await resolveProjectAndCheckAccess(decoded.userId, decoded.role, decoded.email)) {
                    next()
                    return
                } else {
                    return // Response already sent by resolveProjectAndCheckAccess
                }
            } catch (err: any) {
                // Not a platform token, fall through
            }
        }

        // 3. Try API Key
        if (apiKeyLookup) {
            try {
                const apiKeyInfo = await validateApiKey(apiKeyLookup)
                if (apiKeyInfo) {
                    const routeProjectId = req.params.projectId || req.params.id

                    // If the key is project-scoped, it must match this project
                    if (apiKeyInfo.projectId && routeProjectId && apiKeyInfo.projectId !== routeProjectId) {
                        res.status(403).json({ error: 'API Key is scoped to another project' })
                        return
                    }

                    const user = await PlatformUser.findById(apiKeyInfo.userId)
                    if (user) {
                        if (await resolveProjectAndCheckAccess(user._id.toString(), user.role, user.email)) {
                            next()
                            return
                        } else {
                            return // Response already sent
                        }
                    }
                }
            } catch (e: any) {
                // API Key check error, fall through
            }
        }

        res.status(401).json({ error: 'Invalid or expired token' })
    } catch (error: any) {
        const message = error instanceof Error ? error.message : 'Authentication failed'
        res.status(401).json({ error: message })
    }
}
