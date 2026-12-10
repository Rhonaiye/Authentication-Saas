/**
 * Presence REST API Routes
 * 
 * Queryable presence data, separate from WebSocket flow.
 * 
 * GET /api/projects/:projectId/realtime/presence           – All presence data
 * GET /api/projects/:projectId/realtime/presence/:channel   – Channel presence
 */

import { Router, Request, Response } from 'express'
import { getPresenceService } from './PresenceService'

const presenceRouter = Router({ mergeParams: true })

/**
 * Get all presence data for a project.
 */
presenceRouter.get('/', (req: Request, res: Response) => {
    const projectId = req.params.projectId as string
    const presence = getPresenceService()
    const status = presence.getPresenceStatus(projectId)
    res.json(status)
})

/**
 * Get presence for a specific channel.
 */
presenceRouter.get('/:channel', (req: Request, res: Response) => {
    const projectId = req.params.projectId as string
    const channel = req.params.channel as string
    const presence = getPresenceService()
    const channelKey = `${projectId}:${channel}`
    const members = presence.getChannelMembers(channelKey)

    res.json({
        channel,
        onlineCount: members.length,
        members,
    })
})

export default presenceRouter
