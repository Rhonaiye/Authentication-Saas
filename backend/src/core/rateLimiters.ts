import rateLimit from 'express-rate-limit'

/**
 * Common rate limiter configurations for different endpoint types.
 */

// General API rate limiter (100 requests per 15 seconds)
export const apiLimiter = rateLimit({
    windowMs: 15 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
})

// Auth rate limiter (login/signup) - stricter (10 requests per 15 minutes)
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many auth attempts, please try again after 15 minutes.' }
})

// Password reset rate limiter - very strict (5 requests per 1 hour)
export const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many password reset attempts, please try again after an hour.' }
})

// Intensive operations rate limiter (e.g. creating projects)
export const heavyOpsLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many intensive operations, please slow down.' }
})
