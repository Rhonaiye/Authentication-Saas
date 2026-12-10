import { Response, NextFunction } from 'express'
import Project from '../models/project'
import { AuthRequest } from '@/core/authMiddleware'

export const requireProjectAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const projectId = req.params.id || req.params.projectId
    if (!projectId) {
      res.status(400).json({ error: 'Project ID is required' })
      return
    }

    const project = await Project.findById(projectId)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Check if user owns the project
    if (project.owner.toString() !== user.userId) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    // Attach project to request for use in controller
    (req as any).project = project
    next()
  } catch (error) {
    console.error('Error in requireProjectAccess middleware:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const requireProjectMember = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const projectId = req.params.id || req.params.projectId
    if (!projectId) {
      res.status(400).json({ error: 'Project ID is required' })
      return
    }

    const project = await Project.findById(projectId)
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Check if user owns the project (owners always have access)
    if (project.owner.toString() === user.userId) {
      (req as any).project = project
      next()
      return
    }

    // TODO: Check if user is a member of the project
    // For now, only project owners can access
    res.status(403).json({ error: 'Access denied' })
  } catch (error) {
    console.error('Error in requireProjectMember middleware:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
