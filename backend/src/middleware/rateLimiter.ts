import rateLimit from 'express-rate-limit'

/**
 * Default rate limiter for general API endpoints
 */
export const baseLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per `window`
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many requests, please try again later.'
    }
})

/**
 * Strict limiter for sensitive paths (Auth, Signup)
 */
export const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 attempts per hour
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many authentication attempts. Please try again after an hour.'
    }
})

/**
 * Project-specific limiter (could be dynamic based on project settings later)
 */
export const createProjectLimiter = (options: { windowMs?: number, max?: number } = {}) => {
    return rateLimit({
        windowMs: options.windowMs || 60 * 1000, // 1 minute default
        max: options.max || 60, // 60 requests/min default
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            error: 'Project rate limit exceeded'
        }
    })
}
