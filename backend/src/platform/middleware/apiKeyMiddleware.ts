import { Request, Response, NextFunction } from 'express'
import { validateApiKey } from '@/core/apiKeyManager'
import Project from '../models/project'

/**
 * Middleware to require a valid platform API key.
 * If a projectId is present in params, it also verifies that the API key
 * belongs to the owner of that specific project.
 */
export const requireApiKey = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization
        const xApiKey = req.headers['x-api-key']

        let apiKey: string | undefined
        // Support both Bearer token and x-api-key header
        if (authHeader && authHeader.startsWith('Bearer ')) {
            apiKey = authHeader.split(' ')[1]
        } else if (typeof xApiKey === 'string') {
            apiKey = xApiKey
        }

        if (!apiKey) {
            res.status(401).json({ error: 'Missing API Key' })
            return
        }

        const apiKeyInfo = await validateApiKey(apiKey)
        if (!apiKeyInfo) {
            res.status(401).json({ error: 'Invalid API Key' })
            return
        }

        // If projectId is in the path, ensure the key belongs to the project owner
        const projectId = req.params.projectId
        if (projectId) {
            const project = await Project.findById(projectId)
            if (!project) {
                res.status(404).json({ error: 'Project not found' })
                return
            }

            // 1. If the key is project-scoped, it must match this project
            if (apiKeyInfo.projectId && apiKeyInfo.projectId !== projectId) {
                res.status(403).json({ error: 'API Key is scoped to another project' })
                return
            }

            // 2. Regardless of scope, the API Key owner must have access (is owner of project)
            // For project-scoped keys, this is usually true if they matched, but we verify for safety.
            if (project.owner.toString() !== apiKeyInfo.userId) {
                res.status(403).json({ error: 'API Key does not have access to this project' })
                return
            }

            // Attach project for future use
            (req as any).project = project
        }

        // Attach user info from API Key
        (req as any).apiKeyUserId = apiKeyInfo.userId
        next()
    } catch (error) {
        console.error('API Key Middleware error:', error)
        res.status(500).json({ error: 'Internal server error' })
    }
}
