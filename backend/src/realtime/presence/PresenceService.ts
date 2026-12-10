/**
 * Presence Engine
 * 
 * Separate service for tracking user presence.
 * Does NOT mix with core WS logic.
 * 
 * Responsibilities:
 * - Track active users per project
 * - Track active users per channel
 * - TTL heartbeat mechanism
 * - Queryable via REST API
 * 
 * Backed by in-memory Map (upgradeable to Redis Sets with EXPIRE).
 */

interface PresenceEntry {
    userId: string
    joinedAt: number
    lastHeartbeat: number
}

const HEARTBEAT_TTL = 60 * 1000 // 60 seconds

class PresenceService {
    // projectId -> Map<userId, PresenceEntry>
    private projectPresence = new Map<string, Map<string, PresenceEntry>>()
    // channelKey -> Set<userId>
    private channelPresence = new Map<string, Set<string>>()
    // Heartbeat cleanup interval
    private cleanupInterval: ReturnType<typeof setInterval> | null = null

    constructor() {
        // Cleanup stale entries every 30 seconds
        this.cleanupInterval = setInterval(() => this.cleanup(), 30000)
    }

    /**
     * User connected to a project.
     */
    join(projectId: string, userId: string): void {
        if (!this.projectPresence.has(projectId)) {
            this.projectPresence.set(projectId, new Map())
        }
        this.projectPresence.get(projectId)!.set(userId, {
            userId,
            joinedAt: Date.now(),
            lastHeartbeat: Date.now(),
        })
    }

    /**
     * User disconnected from a project.
     */
    leave(projectId: string, userId: string): void {
        const project = this.projectPresence.get(projectId)
        if (project) {
            project.delete(userId)
            if (project.size === 0) {
                this.projectPresence.delete(projectId)
            }
        }

        // Remove from all channels
        for (const [channelKey, users] of this.channelPresence.entries()) {
            if (channelKey.startsWith(projectId)) {
                users.delete(userId)
                if (users.size === 0) {
                    this.channelPresence.delete(channelKey)
                }
            }
        }
    }

    /**
     * User subscribed to a channel.
     */
    joinChannel(channelKey: string, userId: string): void {
        if (!this.channelPresence.has(channelKey)) {
            this.channelPresence.set(channelKey, new Set())
        }
        this.channelPresence.get(channelKey)!.add(userId)
    }

    /**
     * User unsubscribed from a channel.
     */
    leaveChannel(channelKey: string, userId: string): void {
        const channel = this.channelPresence.get(channelKey)
        if (channel) {
            channel.delete(userId)
            if (channel.size === 0) {
                this.channelPresence.delete(channelKey)
            }
        }
    }

    /**
     * Heartbeat from a user (keeps them "alive").
     */
    heartbeat(projectId: string, userId: string): void {
        const project = this.projectPresence.get(projectId)
        if (project) {
            const entry = project.get(userId)
            if (entry) {
                entry.lastHeartbeat = Date.now()
            }
        }
    }

    /**
     * Get all online users in a project.
     */
    getProjectMembers(projectId: string): string[] {
        const project = this.projectPresence.get(projectId)
        if (!project) return []
        return Array.from(project.keys())
    }

    /**
     * Get online users in a specific channel.
     */
    getChannelMembers(channelKey: string): string[] {
        const channel = this.channelPresence.get(channelKey)
        if (!channel) return []
        return Array.from(channel)
    }

    /**
     * Get count of online users per project.
     */
    getProjectOnlineCount(projectId: string): number {
        return this.projectPresence.get(projectId)?.size || 0
    }

    /**
     * Get full presence status for a project.
     */
    getPresenceStatus(projectId: string) {
        const members = this.getProjectMembers(projectId)
        const channels: Record<string, string[]> = {}

        for (const [channelKey, users] of this.channelPresence.entries()) {
            if (channelKey.startsWith(projectId)) {
                const channelName = channelKey.replace(`${projectId}:`, '')
                channels[channelName] = Array.from(users)
            }
        }

        return {
            projectId,
            onlineCount: members.length,
            members,
            channels,
        }
    }

    /**
     * Remove stale entries that haven't sent a heartbeat.
     */
    private cleanup(): void {
        const now = Date.now()
        for (const [projectId, members] of this.projectPresence.entries()) {
            for (const [userId, entry] of members.entries()) {
                if (now - entry.lastHeartbeat > HEARTBEAT_TTL) {
                    this.leave(projectId, userId)
                }
            }
        }
    }

    /**
     * Graceful shutdown.
     */
    shutdown(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval)
            this.cleanupInterval = null
        }
        this.projectPresence.clear()
        this.channelPresence.clear()
    }
}

// Singleton
let presenceInstance: PresenceService | null = null

export function getPresenceService(): PresenceService {
    if (!presenceInstance) {
        presenceInstance = new PresenceService()
    }
    return presenceInstance
}
