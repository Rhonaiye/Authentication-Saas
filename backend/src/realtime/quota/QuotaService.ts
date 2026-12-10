/**
 * Quota Service
 * 
 * Centralized quota validation engine.
 * NEVER check billing inside WebSocket nodes.
 * This service is the single source of truth for:
 * - Concurrent connection limits
 * - Monthly message limits
 * - Channel limits
 * - Message length limits
 * 
 * Backed by in-memory counters (upgradeable to Redis counters).
 */

export enum SubscriptionTier {
    FREE = 'free',
    PRO = 'pro',
    ENTERPRISE = 'enterprise',
}

export interface TierLimits {
    concurrentConnections: number
    messagesPerMonth: number
    channels: number
    maxMessageLength: number
}

const tierLimits: Record<SubscriptionTier, TierLimits> = {
    [SubscriptionTier.FREE]: {
        concurrentConnections: 5,
        messagesPerMonth: 1000,
        channels: 3,
        maxMessageLength: 1000,
    },
    [SubscriptionTier.PRO]: {
        concurrentConnections: 100,
        messagesPerMonth: 50000,
        channels: 999,
        maxMessageLength: 5000,
    },
    [SubscriptionTier.ENTERPRISE]: {
        concurrentConnections: 10000,
        messagesPerMonth: 999999,
        channels: 999999,
        maxMessageLength: 10000,
    },
}

// Centralized counters
const concurrentConnections = new Map<string, number>()
const monthlyMessageCounts = new Map<string, number>()

// Tier cache
const projectTierCache = new Map<string, { tier: SubscriptionTier; cachedAt: number }>()
const TIER_CACHE_TTL = 5 * 60 * 1000

class QuotaService {
    /**
     * Get the subscription tier for a project.
     */
    async getProjectTier(projectId: string): Promise<SubscriptionTier> {
        const cached = projectTierCache.get(projectId)
        if (cached && Date.now() - cached.cachedAt < TIER_CACHE_TTL) {
            return cached.tier
        }

        // In production, fetch from billing database
        const tier = SubscriptionTier.FREE
        projectTierCache.set(projectId, { tier, cachedAt: Date.now() })
        return tier
    }

    /**
     * Set the tier for a project (for admin/billing updates).
     */
    setProjectTier(projectId: string, tier: SubscriptionTier): void {
        projectTierCache.set(projectId, { tier, cachedAt: Date.now() })
    }

    /**
     * Get limits for a tier.
     */
    getLimits(tier: SubscriptionTier): TierLimits {
        return tierLimits[tier]
    }

    // ─── Connection Tracking ────────────────────────────────────

    recordConnectionStart(projectId: string): void {
        const current = concurrentConnections.get(projectId) || 0
        concurrentConnections.set(projectId, current + 1)
    }

    recordConnectionEnd(projectId: string): void {
        const current = concurrentConnections.get(projectId) || 0
        if (current > 0) {
            concurrentConnections.set(projectId, current - 1)
        }
    }

    getConcurrentConnections(projectId: string): number {
        return concurrentConnections.get(projectId) || 0
    }

    // ─── Message Tracking ──────────────────────────────────────

    recordMessage(projectId: string): void {
        const key = this.getMonthKey(projectId)
        const current = monthlyMessageCounts.get(key) || 0
        monthlyMessageCounts.set(key, current + 1)
    }

    getMonthlyMessageCount(projectId: string): number {
        return monthlyMessageCounts.get(this.getMonthKey(projectId)) || 0
    }

    // ─── Quota Checks ──────────────────────────────────────────

    async canConnect(projectId: string): Promise<{ allowed: boolean; reason?: string; limit?: number; current?: number }> {
        const tier = await this.getProjectTier(projectId)
        const limits = this.getLimits(tier)
        const current = this.getConcurrentConnections(projectId)

        if (current >= limits.concurrentConnections) {
            return { allowed: false, reason: 'concurrent_connections', limit: limits.concurrentConnections, current }
        }
        return { allowed: true, limit: limits.concurrentConnections, current }
    }

    async canSendMessage(projectId: string, messageLength?: number): Promise<{ allowed: boolean; reason?: string }> {
        const tier = await this.getProjectTier(projectId)
        const limits = this.getLimits(tier)
        const current = this.getMonthlyMessageCount(projectId)

        if (current >= limits.messagesPerMonth) {
            return { allowed: false, reason: 'messages_per_month' }
        }

        if (messageLength && messageLength > limits.maxMessageLength) {
            return { allowed: false, reason: 'message_length' }
        }

        return { allowed: true }
    }

    async canCreateChannel(projectId: string, currentChannelCount: number): Promise<{ allowed: boolean; reason?: string }> {
        const tier = await this.getProjectTier(projectId)
        const limits = this.getLimits(tier)

        if (currentChannelCount >= limits.channels) {
            return { allowed: false, reason: 'channels' }
        }
        return { allowed: true }
    }

    // ─── Status & Reporting ─────────────────────────────────────

    async getLimitStatus(projectId: string) {
        const tier = await this.getProjectTier(projectId)
        const limits = this.getLimits(tier)
        const concurrent = this.getConcurrentConnections(projectId)
        const messages = this.getMonthlyMessageCount(projectId)

        return {
            tier,
            limits,
            usage: { concurrentConnections: concurrent, monthlyMessages: messages },
            percentUsed: {
                connections: limits.concurrentConnections > 0 ? (concurrent / limits.concurrentConnections) * 100 : 0,
                messages: limits.messagesPerMonth > 0 ? (messages / limits.messagesPerMonth) * 100 : 0,
            },
        }
    }

    resetMonthlyCount(projectId: string): void {
        monthlyMessageCounts.delete(this.getMonthKey(projectId))
    }

    private getMonthKey(projectId: string, offset = 0): string {
        const now = new Date()
        now.setMonth(now.getMonth() + offset)
        return `${projectId}:${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    }
}

// Singleton
let quotaServiceInstance: QuotaService | null = null

export function getQuotaService(): QuotaService {
    if (!quotaServiceInstance) {
        quotaServiceInstance = new QuotaService()
    }
    return quotaServiceInstance
}
