import { Request, Response, NextFunction } from 'express'
import rateLimit from 'express-rate-limit'
import { IProject } from '../platform/models/project'

/**
 * Dynamic Rate Limiter
 * Applies project-specific limits based on database settings.
 * If no settings exist, it falls back to common platform defaults.
 */
const usage = new Map<string, { count: number, resetAt: number }>()

export const dynamicProjectRateLimiter = (req: Request, res: Response, next: NextFunction) => {
    const project = (req as any).project as IProject

    // Default limits
    let windowMs = 60000 // 1 minute
    let max = 100 // 100 requests

    // Override if project settings are defined
    if (project?.settings?.security) {
        const sec = project.settings.security
        if (sec.rate_limit_window_ms) windowMs = sec.rate_limit_window_ms
        if (sec.rate_limit_max_req) max = sec.rate_limit_max_req
    }

    const key = `${project?._id || 'global'}_${req.ip}`
    const now = Date.now()
    const record = usage.get(key)

    if (!record || now > record.resetAt) {
        usage.set(key, { count: 1, resetAt: now + windowMs })
        res.setHeader('X-RateLimit-Limit', max)
        res.setHeader('X-RateLimit-Remaining', max - 1)
        return next()
    }

    if (record.count >= max) {
        res.setHeader('Retry-After', Math.ceil((record.resetAt - now) / 1000))
        res.status(429).json({
            error: 'Too many requests.',
            message: `Project-level rate limit exceeded (${max} req/${windowMs / 1000}s).`,
            retryAfter: Math.ceil((record.resetAt - now) / 1000)
        })
        return
    }

    record.count++
    res.setHeader('X-RateLimit-Limit', max)
    res.setHeader('X-RateLimit-Remaining', max - record.count)
    next()
}
