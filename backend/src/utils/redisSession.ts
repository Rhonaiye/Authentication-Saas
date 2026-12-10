import Redis from 'ioredis'

let redisClient: Redis | null = null

/**
 * Get or create a singleton Redis client.
 * Falls back gracefully if REDIS_URL is not configured (non-fatal degraded mode).
 */
export const getRedisClient = (): Redis | null => {
    if (redisClient) return redisClient

    const redisUrl = process.env.REDIS_URL
    if (!redisUrl) {
        // Redis is optional – run in degraded mode (session revocation won't use cache)
        return null
    }

    try {
        redisClient = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: false,
        })

        redisClient.on('error', (err) => {
            console.error('[Redis] Connection error (non-fatal):', err.message)
        })

        redisClient.on('connect', () => {
            console.log('[Redis] Connected')
        })

        return redisClient
    } catch (err) {
        console.error('[Redis] Failed to initialize (non-fatal):', err)
        return null
    }
}

// ─── Key Builders ────────────────────────────────────────────────────────────

const sessionRevokedKey = (sessionId: string) => `session:revoked:${sessionId}`
const tokenRevokedKey = (token: string) => `token:revoked:${token}`
const rateLimitKey = (namespace: string, identifier: string) => `ratelimit:${namespace}:${identifier}`

// ─── Session Revocation ───────────────────────────────────────────────────────

/**
 * Mark a session as revoked in Redis for instant edge-level blocking.
 * TTL is set to match the original session lifetime so it self-cleans.
 */
export const markSessionRevoked = async (sessionId: string, ttlSeconds = 604800): Promise<void> => {
    const redis = getRedisClient()
    if (!redis) return
    try {
        await redis.set(sessionRevokedKey(sessionId), '1', 'EX', ttlSeconds)
    } catch (err) {
        console.error('[Redis] markSessionRevoked error:', err)
    }
}

/**
 * Check if a session is revoked (O(1) Redis lookup, no DB hit).
 */
export const isSessionRevoked = async (sessionId: string): Promise<boolean> => {
    const redis = getRedisClient()
    if (!redis) return false
    try {
        const val = await redis.get(sessionRevokedKey(sessionId))
        return val === '1'
    } catch {
        return false // Fail open (non-fatal)
    }
}

/**
 * Mark a raw JWT token as revoked (for explicit token invalidation).
 */
export const markTokenRevoked = async (token: string, ttlSeconds = 3600): Promise<void> => {
    const redis = getRedisClient()
    if (!redis) return
    try {
        // Only store a hash of the token for security
        const { createHash } = await import('crypto')
        const hash = createHash('sha256').update(token).digest('hex')
        await redis.set(tokenRevokedKey(hash), '1', 'EX', ttlSeconds)
    } catch (err) {
        console.error('[Redis] markTokenRevoked error:', err)
    }
}

/**
 * Check if a raw JWT token has been explicitly revoked.
 */
export const isTokenRevoked = async (token: string): Promise<boolean> => {
    const redis = getRedisClient()
    if (!redis) return false
    try {
        const { createHash } = await import('crypto')
        const hash = createHash('sha256').update(token).digest('hex')
        const val = await redis.get(tokenRevokedKey(hash))
        return val === '1'
    } catch {
        return false
    }
}

// ─── Redis Token Bucket Rate Limiter ────────────────────────────────────────

/**
 * Token bucket rate limiter backed by Redis.
 * Returns { allowed, remaining, resetAfterMs }.
 * Falls back to allowed=true if Redis is unavailable (non-fatal).
 *
 * @param namespace   - logical bucket group (e.g. 'auth:login')
 * @param identifier  - unique key to throttle (e.g. IP address or email)
 * @param maxRequests - maximum requests allowed in the window
 * @param windowSecs  - sliding window duration in seconds
 */
export const checkRateLimit = async (
    namespace: string,
    identifier: string,
    maxRequests: number = 20,
    windowSecs: number = 60
): Promise<{ allowed: boolean; remaining: number; resetAfterMs: number }> => {
    const redis = getRedisClient()

    if (!redis) {
        return { allowed: true, remaining: maxRequests, resetAfterMs: windowSecs * 1000 }
    }

    const key = rateLimitKey(namespace, identifier)
    const now = Date.now()
    const windowMs = windowSecs * 1000

    try {
        const pipeline = redis.pipeline()
        // Remove tokens older than the window
        pipeline.zremrangebyscore(key, '-inf', now - windowMs)
        // Count current bucket size
        pipeline.zcard(key)
        // Add current request with timestamp as score
        pipeline.zadd(key, now, `${now}-${Math.random()}`)
        // Reset TTL on the key
        pipeline.expire(key, windowSecs + 1)

        const results = await pipeline.exec()
        const count = (results?.[1]?.[1] as number) || 0

        if (count >= maxRequests) {
            return { allowed: false, remaining: 0, resetAfterMs: windowMs }
        }

        return { allowed: true, remaining: maxRequests - count - 1, resetAfterMs: windowMs }
    } catch (err) {
        console.error('[Redis] checkRateLimit error:', err)
        return { allowed: true, remaining: maxRequests, resetAfterMs: windowMs * 1000 }
    }
}
