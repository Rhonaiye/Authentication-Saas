import { Response } from 'express'
import mongoose from 'mongoose'
import crypto from 'crypto'
import Project, { IProject } from '../models/project'
import PlatformUser from '../models/platformUser'
import { encryptURI, decryptURI } from '@/utils/encryption'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import { AuthRequest } from '@/core/authMiddleware'
import { hashPlatformUserPassword } from '@/utils/hash'
import { logPlatformAction } from '@/utils/auditService'
import UsageTracker from '../models/usageTracker'
import ApiRequestLog from '../models/apiRequestLog'
import PlatformAuditLog from '../models/platformAuditLog'
import { sendRoleChangeEmail, sendProjectInvitationEmail } from '@/utils/emailService'
import { getQuotaService } from '../../realtime/quota/QuotaService'
import { generateApiKey } from '@/core/apiKeyManager'
import { getUsageStats } from '../../realtime/usageTracker'

const getDatabaseName = (projectId: string): string => {
  const prefix = process.env.PROJECT_DB_PREFIX || 'cloudspak_project_'
  return `${prefix}${projectId}`
}

export const createProject = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { name, description, database_mode, external_uri } = req.body

    if (!name || !database_mode) {
      res.status(400).json({
        error: 'Missing required fields: name, database_mode'
      })
      return
    }

    if (
      database_mode !== 'managed' &&
      database_mode !== 'external'
    ) {
      res.status(400).json({ error: 'Invalid database_mode' })
      return
    }

    if (database_mode === 'external' && !external_uri) {
      res.status(400).json({
        error: 'external_uri required for external database mode'
      })
      return
    }

    const projectId = new mongoose.Types.ObjectId()
    const apiKey = await generateApiKey(user.userId, `${name} Default Key`, projectId)
    const jwtSecret = crypto.randomBytes(32).toString('hex')
    const projectData: any = {
      _id: projectId,
      name,
      description,
      owner: user.userId,
      database_mode,
      api_key: apiKey,
      jwt_secret: jwtSecret,
      is_active: true
    }

    if (database_mode === 'managed') {
      projectData.database_name = getDatabaseName(crypto.randomUUID())
    } else {
      try {
        projectData.encrypted_external_uri = encryptURI(external_uri)
      } catch (encryptError) {
        res.status(400).json({ error: 'Failed to encrypt external URI' })
        return
      }
    }

    const project = new Project(projectData)
    await project.save()

    // Initialize base models in project DB
    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        project._id.toString(),
        project as IProject
      )
      const modelFactory = getModelFactory()
      modelFactory.registerModels(connection)

      // Auto-create project admin (mirrors the platform user who created the project)
      try {
        const platformUser = await PlatformUser.findById(user.userId)
        if (platformUser) {
          const ProjectUserModel = modelFactory.getProjectUserModel(connection)
          const randomPassword = crypto.randomBytes(32).toString('hex')
          await ProjectUserModel.create({
            name: platformUser.name,
            email: platformUser.email,
            password_hash: await hashPlatformUserPassword(randomPassword),
            role: 'admin',
            is_active: true,
            is_verified: true,
            metadata: { platform_user_id: user.userId }
          })
        }
      } catch (adminError) {
        console.error('Failed to create project admin user:', adminError)
      }

      // Auto-create built-in Users resource definition
      try {
        const ResourceDefinitionModel = modelFactory.getResourceDefinitionModel(connection)
        await ResourceDefinitionModel.create({
          name: 'users',
          displayName: 'Users',
          description: 'Built-in project users and authentication model. Add custom fields here.',
          fields: [
            { name: 'email', type: 'email', required: true },
            { name: 'name', type: 'string', required: true },
            { name: 'role', type: 'enum', enum: ['admin', 'editor', 'viewer', 'member'], default: 'member' },
            { name: 'is_active', type: 'boolean', default: true },
            { name: 'is_verified', type: 'boolean', default: false }
          ],
          permissions: {
            canCreate: ['admin'],
            canRead: ['admin', 'editor', 'viewer', 'member'],
            canUpdate: ['admin', 'editor'],
            canDelete: ['admin']
          },
          owner: user.userId,
          is_active: true
        })
      } catch (resourceError) {
        console.error('Failed to create built-in users resource:', resourceError)
      }
    } catch (dbError) {
      console.error('Failed to initialize project database:', dbError)
    }

    // Log project creation
    await logPlatformAction({
      actor: user.userId,
      action: 'create_project',
      resource: 'Project',
      resourceId: project._id.toString(),
      details: { name: project.name, database_mode: project.database_mode },
      ip: req.ip
    })

    res.status(201).json({
      message: 'Project created successfully',
      project: {
        id: project._id,
        name: project.name,
        description: project.description,
        owner: project.owner,
        database_mode: project.database_mode,
        api_key: apiKey,
        is_active: project.is_active,
        createdAt: project.createdAt
      }
    })
  } catch (error) {
    console.error('Error creating project:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getProject = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const project = await Project.findById(id).populate('owner', 'name email')

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Check if user owns or is member of project
    if (project.owner._id.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    res.json({
      project: {
        id: project._id,
        name: project.name,
        description: project.description,
        owner: project.owner,
        database_mode: project.database_mode,
        database_name: project.database_name,
        api_key: project.api_key,
        jwt_secret: project.jwt_secret,
        is_active: project.is_active,
        settings: project.settings,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
      }
    })
  } catch (error) {
    console.error('Error getting project:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateProject = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const { name, description, settings, database_mode, external_uri } = req.body

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can update project' })
      return
    }

    if (name) project.name = name
    if (description !== undefined) project.description = description

    if (database_mode) {
      if (database_mode !== 'managed' && database_mode !== 'external') {
        res.status(400).json({ error: 'Invalid database_mode' })
        return
      }

      if (database_mode === 'external' && !external_uri && !project.encrypted_external_uri) {
        res.status(400).json({ error: 'external_uri required for external database mode' })
        return
      }

      if (database_mode === 'managed' && project.database_mode === 'external') {
        project.database_name = getDatabaseName(crypto.randomUUID())
        project.encrypted_external_uri = undefined
      }

      project.database_mode = database_mode
    }

    if (external_uri && project.database_mode === 'external') {
      try {
        project.encrypted_external_uri = encryptURI(external_uri)
        project.database_name = undefined
      } catch (encryptError) {
        res.status(400).json({ error: 'Failed to encrypt external URI' })
        return
      }
    }

    if (settings) {
      // Deep merge settings (specifically for security sub-object)
      const mergeSettings = (target: any, source: any) => {
        for (const key of Object.keys(source)) {
          if (source[key] instanceof Object && key in target) {
            Object.assign(source[key], mergeSettings(target[key], source[key]))
          }
        }
        Object.assign(target || {}, source)
        return target
      }

      project.settings = mergeSettings(project.settings || {}, settings)
      project.markModified('settings')
    }

    await project.save()

    // Log project update
    await logPlatformAction({
      actor: user.userId,
      action: 'update_project',
      resource: 'Project',
      resourceId: project._id.toString(),
      details: { name: project.name },
      ip: req.ip
    })

    res.json({
      message: 'Project updated successfully',
      project: {
        id: project._id,
        name: project.name,
        description: project.description,
        owner: project.owner,
        database_mode: project.database_mode,
        database_name: project.database_name,
        settings: project.settings
      }
    })
  } catch (error) {
    console.error('Error updating project:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const deleteProject = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const project = await Project.findById(id)

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can delete project' })
      return
    }

    // Close project DB connection
    try {
      const connectionManager = getConnectionManager()
      await connectionManager.closeConnection(id)
    } catch (error) {
      console.error('Error closing project connection:', error)
    }

    // Delete project record
    await Project.findByIdAndDelete(id)

    // Log project deletion
    await logPlatformAction({
      actor: user.userId,
      action: 'delete_project',
      resource: 'Project',
      resourceId: id,
      details: { name: project.name },
      ip: req.ip
    })

    res.json({ message: 'Project deleted successfully' })
  } catch (error) {
    console.error('Error deleting project:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const listProjects = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const projects = await Project.find({
      owner: user.userId,
      is_active: true
    }).select('-encrypted_external_uri')

    res.json({
      projects: projects.map((p) => ({
        id: p._id,
        name: p.name,
        description: p.description,
        database_mode: p.database_mode,
        api_key: p.api_key,
        jwt_secret: p.jwt_secret,
        is_active: p.is_active,
        settings: p.settings,
        createdAt: p.createdAt
      }))
    })
  } catch (error) {
    console.error('Error listing projects:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getProjectStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const project = await Project.findById(id)

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    // Get project member count
    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        id,
        project as IProject
      )
      const modelFactory = getModelFactory()
      const ProjectMemberModel = modelFactory.getProjectMemberModel(connection)
      const memberCount = await ProjectMemberModel.countDocuments()

      res.json({
        stats: {
          projectId: project._id,
          memberCount,
          databaseMode: project.database_mode,
          createdAt: project.createdAt
        }
      })
    } catch (error) {
      res.json({
        stats: {
          projectId: project._id,
          memberCount: 0,
          databaseMode: project.database_mode,
          createdAt: project.createdAt
        }
      })
    }
  } catch (error) {
    console.error('Error getting project stats:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const inviteProjectMember = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const { email, role } = req.body

    if (!email || !role) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can invite members' })
      return
    }

    const invitedUser = await PlatformUser.findOne({ email })
    if (!invitedUser) {
      res.status(400).json({ error: 'User with this email not found' })
      return
    }

    // Add member to project
    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        id,
        project as IProject
      )
      const modelFactory = getModelFactory()
      const ProjectMemberModel = modelFactory.getProjectMemberModel(connection)

      const existingMember = await ProjectMemberModel.findOne({
        platform_user_id: invitedUser._id
      })

      if (existingMember) {
        res.status(400).json({ error: 'User is already a project member' })
        return
      }

      await ProjectMemberModel.create({
        platform_user_id: invitedUser._id,
        role,
        invited_by: user.userId,
        status: 'accepted'
      })

      // Log member invitation
      await logPlatformAction({
        actor: user.userId,
        action: 'invite_member',
        resource: 'Project',
        resourceId: id,
        details: { member_email: email, role },
        ip: req.ip
      })

      // Send invitation email
      const inviteLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/projects/${id}/accept-invite`
      sendProjectInvitationEmail(
        email,
        project.name,
        user.email || 'Admin',
        inviteLink,
        project.settings?.notifications?.resend_api_key
      )
    } catch (dbError) {
      console.error('Error adding project member:', dbError)
      res.status(500).json({ error: 'Failed to add project member' })
      return
    }

    res.json({
      message: 'Member invited successfully',
      member: {
        email: invitedUser.email,
        role
      }
    })
  } catch (error) {
    console.error('Error inviting project member:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const listProjectMembers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    if (!id || typeof id !== "string") {
      res.status(400).json({ error: "Invalid project ID" })
      return
    }
    const project = await Project.findById(id)

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Check access
    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        id,
        project as IProject
      )
      const modelFactory = getModelFactory()
      const ProjectMemberModel = modelFactory.getProjectMemberModel(connection)

      const members = await ProjectMemberModel.find().lean()

      res.json({ members })
    } catch (error) {
      res.json({ members: [] })
    }
  } catch (error) {
    console.error('Error listing project members:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateProjectMember = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { id, memberId } = req.params
    if (!id || typeof id !== "string" || !memberId || typeof memberId !== "string") {
      res.status(400).json({ error: "Invalid parameters" })
      return
    }
    const { role } = req.body

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can update members' })
      return
    }

    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        id,
        project as IProject
      )
      const modelFactory = getModelFactory()
      const ProjectMemberModel = modelFactory.getProjectMemberModel(connection)

      const member = await ProjectMemberModel.findByIdAndUpdate(
        memberId,
        { role },
        { returnDocument: 'after' }
      )

      if (!member) {
        res.status(404).json({ error: 'Member not found' })
        return
      }

      // Log member role update
      await logPlatformAction({
        actor: user.userId,
        action: 'update_member_role',
        resource: 'Project',
        resourceId: id,
        details: { member_id: memberId, new_role: role },
        ip: req.ip
      })

      // Send role change email
      const platformUser = await PlatformUser.findById(member.platform_user_id)
      if (platformUser) {
        sendRoleChangeEmail(
          platformUser.email,
          project.name,
          'previous',
          role,
          project.settings?.notifications?.resend_api_key
        )
      }

      res.json({
        message: 'Member updated successfully',
        member
      })
    } catch (error) {
      res.status(500).json({ error: 'Failed to update member' })
    }
  } catch (error) {
    console.error('Error updating project member:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const removeProjectMember = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { id, memberId } = req.params
    if (!id || typeof id !== "string" || !memberId || typeof memberId !== "string") {
      res.status(400).json({ error: "Invalid parameters" })
      return
    }

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can remove members' })
      return
    }

    try {
      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(
        id,
        project as IProject
      )
      const modelFactory = getModelFactory()
      const ProjectMemberModel = modelFactory.getProjectMemberModel(connection)

      await ProjectMemberModel.findByIdAndDelete(memberId)

      // Log member removal
      await logPlatformAction({
        actor: user.userId,
        action: 'remove_member',
        resource: 'Project',
        resourceId: id,
        details: { member_id: memberId },
        ip: req.ip
      })

      res.json({
        message: 'Member removed successfully'
      })
    } catch (error) {
      res.status(500).json({ error: 'Failed to remove member' })
    }
  } catch (error) {
    console.error('Error removing project member:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getProjectAnalytics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const id = req.params.id as string
    const project = await Project.findById(id)

    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only owner can view analytics' })
      return
    }

    const currentPeriod = new Date().toISOString().substring(0, 7)
    const analytics = await UsageTracker.findOne({
      project_id: id,
      period: currentPeriod
    })

    const history = await UsageTracker.find({
      project_id: id
    }).sort({ period: -1 }).limit(6)

    // Fetch last 15 detailed logs for activity feed
    const recentLogs = await ApiRequestLog.find({
      project_id: id
    }).sort({ timestamp: -1 }).limit(15)

    // Calculate traffic trend based on requested range
    const range = (req.query.range as string) || '24h'
    let lookbackHours = 24
    let format = "%Y-%m-%d %H:00"

    if (range === '7d') {
      lookbackHours = 24 * 7
      format = "%Y-%m-%d"
    } else if (range === '30d') {
      lookbackHours = 24 * 30
      format = "%Y-%m-%d"
    }

    const startTime = new Date(Date.now() - lookbackHours * 60 * 60 * 1000)
    let trendData: any[] = []

    try {
      trendData = await ApiRequestLog.aggregate([
        { $match: { project_id: new mongoose.Types.ObjectId(id as string), timestamp: { $gte: startTime } } },
        {
          $group: {
            _id: { $dateToString: { format, date: "$timestamp" } },
            count: { $sum: 1 },
            failed: { $sum: { $cond: [{ $gte: ["$status_code", 400] }, 1, 0] } }
          }
        },
        { $sort: { "_id": 1 } }
      ])
    } catch (aggErr) {
      console.error('Failed to aggregate trend stats:', aggErr)
    }

    // Count users and resources on the fly for accuracy
    let projectUsersCount = analytics?.project_users || 0
    let resourcesCount = analytics?.resources_count || 0
    let activeSessionsCount = 0

    try {
      const connection = await getConnectionManager().getConnection(id, project)
      const factory = getModelFactory()

      const ProjectUserModel = factory.getProjectUserModel(connection)
      projectUsersCount = await ProjectUserModel.countDocuments()

      const ResourceDefModel = factory.getResourceDefinitionModel(connection)
      resourcesCount = await ResourceDefModel.countDocuments()

      const SessionModel = factory.getSessionModel(connection)
      activeSessionsCount = await SessionModel.countDocuments({
        type: 'auth',
        is_revoked: { $ne: true },
        expires_at: { $gt: new Date() }
      })

      // Sync back to UsageTracker if analytics exist
      if (analytics) {
        analytics.project_users = projectUsersCount
        analytics.resources_count = resourcesCount
        await analytics.save()
      }
    } catch (e) {
      console.error('Failed to sync real-time analytics counts:', e)
    }

    res.json({
      project_id: id,
      summary: {
        total_requests: analytics?.api_calls || 0,
        requests_24h: trendData.reduce((acc, curr) => acc + curr.count, 0),
        failed_requests_24h: trendData.reduce((acc, curr) => acc + curr.failed, 0),
        storage_bytes: analytics?.storage_bytes || 0,
        project_users: projectUsersCount,
        active_sessions: activeSessionsCount,
        resources_count: resourcesCount,
        avg_latency: Math.round(analytics?.avg_response_time_ms || 0),
        trend_percent: history.length > 1 ? Math.round(((analytics?.api_calls || 0) / (history[1].api_calls || 1) - 1) * 100) : 0
      },
      current: {
        period: currentPeriod,
        api_calls: analytics?.api_calls || 0,
        failed_calls: analytics?.failed_calls || 0,
        storage_bytes: analytics?.storage_bytes || 0,
        project_users: projectUsersCount,
        active_sessions: activeSessionsCount,
        resources_count: resourcesCount,
        avg_response_time_ms: analytics?.avg_response_time_ms || 0,
        max_response_time_ms: analytics?.max_response_time_ms || 0
      },
      history: history.reverse(),
      trend: trendData,
      recent_logs: recentLogs
    })
  } catch (error) {
    console.error('Error fetching analytics:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getGlobalAnalytics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) { res.status(401).json({ error: 'Unauthorized' }); return }

    const projects = await Project.find({ owner: user.userId, is_active: true })
    const projectIds = projects.map(p => p._id)

    const currentPeriod = new Date().toISOString().substring(0, 7)

    // Aggregate UsageTracker for current period across all projects
    const aggregateStats = await UsageTracker.aggregate([
      { $match: { project_id: { $in: projectIds }, period: currentPeriod } },
      {
        $group: {
          _id: null,
          total_api_calls: { $sum: "$api_calls" },
          total_failed_calls: { $sum: "$failed_calls" },
          total_storage: { $sum: "$storage_bytes" },
          total_resources: { $sum: "$resources_count" },
          avg_latency: { $avg: "$avg_response_time_ms" }
        }
      }
    ])

    // Get 24h requests across all projects
    const startTime24h = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const requests24h = await ApiRequestLog.countDocuments({
      project_id: { $in: projectIds },
      timestamp: { $gte: startTime24h }
    })

    const stats = aggregateStats[0] || {
      total_api_calls: 0,
      total_failed_calls: 0,
      total_storage: 0,
      total_resources: 0,
      avg_latency: 0
    }

    // Get recent activity across all projects
    const globalLogs = await ApiRequestLog.find({
      project_id: { $in: projectIds }
    }).sort({ timestamp: -1 }).limit(10)

    res.json({
      summary: {
        total_requests: stats.total_api_calls,
        requests_24h: requests24h,
        total_storage: stats.total_storage,
        total_resources: stats.total_resources,
        avg_latency: Math.round(stats.avg_latency || 0),
        active_projects: projects.length
      },
      recent_logs: globalLogs
    })
  } catch (error) {
    console.error('Error fetching global analytics:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

/**
 * Manage Project-Level End Users (App Users)
 */

export const listProjectAppUsers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    const project = await Project.findById(id)
    if (!project) { res.status(404).json({ error: 'Project not found' }); return }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(id, project as IProject)
    const modelFactory = getModelFactory()
    const ProjectUserModel = modelFactory.getProjectUserModel(connection)

    const users = await ProjectUserModel.find().select('-password_hash').sort({ createdAt: -1 })
    res.json({ users })
  } catch (error) {
    console.error('Error listing app users:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const createProjectAppUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    const { name, email, password, role } = req.body
    const project = await Project.findById(id)
    if (!project) { res.status(404).json({ error: 'Project not found' }); return }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(id, project as IProject)
    const modelFactory = getModelFactory()
    const ProjectUserModel = modelFactory.getProjectUserModel(connection)

    const existing = await ProjectUserModel.findOne({ email: email.toLowerCase() })
    if (existing) { res.status(400).json({ error: 'User already exists' }); return }

    const newUser = await ProjectUserModel.create({
      name,
      email: email.toLowerCase(),
      password_hash: await hashPlatformUserPassword(password || crypto.randomBytes(16).toString('hex')),
      role: role || 'member',
      is_active: true,
      is_verified: true
    })

    res.status(201).json({ user: newUser })
  } catch (error) {
    console.error('Error creating app user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const deleteProjectAppUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id, userId } = req.params
    const project = await Project.findById(id)
    if (!project) { res.status(404).json({ error: 'Project not found' }); return }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(id, project as IProject)
    const modelFactory = getModelFactory()
    const ProjectUserModel = modelFactory.getProjectUserModel(connection)

    await ProjectUserModel.findByIdAndDelete(userId)
    res.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Error deleting app user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateProjectAppUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id, userId } = req.params
    const { name, role, is_active, is_verified } = req.body
    const project = await Project.findById(id)
    if (!project) { res.status(404).json({ error: 'Project not found' }); return }

    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(id, project as IProject)
    const modelFactory = getModelFactory()
    const ProjectUserModel = modelFactory.getProjectUserModel(connection)

    const userToUpdate = await ProjectUserModel.findById(userId)
    if (!userToUpdate) { res.status(404).json({ error: 'User not found' }); return }

    if (name) userToUpdate.name = name
    if (role) userToUpdate.role = role
    if (is_active !== undefined) userToUpdate.is_active = is_active
    if (is_verified !== undefined) userToUpdate.is_verified = is_verified

    await userToUpdate.save()

    res.json({ message: 'User updated successfully', user: userToUpdate })
  } catch (error) {
    console.error('Error updating app user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getProjectAuditLogs = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Check if user is owner or collaborator
    // For now, only owner check for simplicity, but could be expanded
    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    const rawLogs = await PlatformAuditLog.find({
      $or: [
        { resourceId: id },
        { 'details.projectId': id }
      ]
    }).sort({ timestamp: -1 }).limit(100).lean()

    const actorIds = [...new Set(rawLogs.map(l => l.actor?.toString()).filter(Boolean))]
    const users = await PlatformUser.find({ _id: { $in: actorIds } }).select('email').lean()

    const userMap = users.reduce((acc: any, u) => {
      acc[u._id.toString()] = u.email
      return acc
    }, {})

    const logs = rawLogs.map(log => {
      const email = userMap[log.actor?.toString()]
      if (email) {
        return {
          ...log,
          details: {
            ...(log.details || {}),
            userEmail: email
          }
        }
      }
      return log
    })

    res.json({ logs })
  } catch (error) {
    console.error('Error fetching project logs:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const rotateProjectApiKey = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only project owner can rotate API keys' })
      return
    }

    // Generate new API key (this automatically deactivates old keys for this project)
    const newApiKey = await generateApiKey(user.userId, `${project.name} API Key`, project._id.toString())

    // Update project document
    project.api_key = newApiKey
    await project.save()

    // Log rotation
    await logPlatformAction({
      actor: user.userId,
      action: 'rotate_project_api_key',
      resource: 'Project',
      resourceId: project._id.toString(),
      details: { name: project.name },
      ip: req.ip
    })

    res.json({
      message: 'API Key rotated successfully. Old keys are now invalid.',
      api_key: newApiKey
    })
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const rotateProjectJwtSecret = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Only project owner can rotate JWT secrets' })
      return
    }

    // Generate new secure secret
    const newSecret = crypto.randomBytes(32).toString('hex')

    // Update project document
    project.jwt_secret = newSecret
    await project.save()

    // Log rotation
    await logPlatformAction({
      actor: user.userId,
      action: 'rotate_project_jwt_secret',
      resource: 'Project',
      resourceId: project._id.toString(),
      details: { name: project.name },
      ip: req.ip
    })

    res.json({
      message: 'JWT Signing Secret rotated. All active end-user sessions for this project are now invalid.',
      jwt_secret: newSecret
    })
  } catch (error) {
    console.error('Error rotating project JWT secret:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getProjectRealtimeMetrics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid project ID format' })
      return
    }

    const quotaService = getQuotaService()
    const status = await quotaService.getLimitStatus(id)

    // Send back formatted metrics
    res.json({
      tier: status.tier,
      limits: status.limits,
      concurrentConnections: status.usage.concurrentConnections,
      monthlyMessages: status.usage.monthlyMessages,
      recentUsage: [] // Keeping for backward compatibility if needed, though replaced by quota service
    })
  } catch (error) {
    console.error('Error fetching realtime metrics:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getApiRequestDetail = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { id, logId } = req.params
    if (!id || typeof id !== 'string' || !logId || typeof logId !== 'string') {
      res.status(400).json({ error: 'Invalid parameters' })
      return
    }

    // Verify project ownership
    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    // Fetch the detailed log
    const log = await ApiRequestLog.findById(logId)
    if (!log) {
      res.status(404).json({ error: 'API request log not found' })
      return
    }

    // Verify the log belongs to this project
    if (log.project_id.toString() !== id) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    res.json({ log })
  } catch (error) {
    console.error('Error fetching API request detail:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getAuditLogDetail = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { id, logId } = req.params
    if (!id || typeof id !== 'string' || !logId || typeof logId !== 'string') {
      res.status(400).json({ error: 'Invalid parameters' })
      return
    }

    // Verify project ownership
    const project = await Project.findById(id)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    // Fetch the audit log
    const log = await PlatformAuditLog.findById(logId).lean()
    if (!log) {
      res.status(404).json({ error: 'Audit log not found' })
      return
    }

    // Verify the log is related to this project
    const isRelatedToProject =
      log.resourceId?.toString() === id ||
      (log.details && typeof log.details === 'object' && 'projectId' in log.details && log.details.projectId === id)

    if (!isRelatedToProject) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    let enrichedLog = log
    if (log.actor) {
      const logUser = await PlatformUser.findById(log.actor).select('email').lean()
      if (logUser) {
        enrichedLog = {
          ...log,
          details: {
            ...(log.details || {}),
            userEmail: logUser.email
          }
        } as any
      }
    }

    res.json({ log: enrichedLog })
  } catch (error) {
    console.error('Error fetching audit log detail:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
