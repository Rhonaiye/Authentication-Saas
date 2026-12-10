import { Request, Response } from 'express';
import crypto from 'crypto';

/**
 * POST /api/projects/:projectId/jwt/rotate
 * Rotates JWT secret for a project with grace period
 */
export const rotateJWTSecret = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { gracePeriodMinutes = 30 } = req.body;

    const Project = (req as any).Project;
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is project owner/admin
    const projectUser = (req as any).user;
    if (projectUser.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can rotate JWT secret' });
    }

    // Generate new secret
    const newSecret = crypto.randomBytes(32).toString('hex');

    // Set grace period expiry (current time + gracePeriodMinutes)
    const gracePeriodExpiry = new Date();
    gracePeriodExpiry.setMinutes(gracePeriodExpiry.getMinutes() + gracePeriodMinutes);

    // Update project with rotation info
    await Project.findByIdAndUpdate(projectId, {
      'jwt_config.current_secret': newSecret,
      'jwt_config.previous_secret': project.jwt_secret,
      'jwt_config.grace_period_until': gracePeriodExpiry,
    });

    res.json({
      message: 'JWT secret rotation initiated',
      gracePeriodUntil: gracePeriodExpiry,
      newSecretPreview: `${newSecret.substring(0, 8)}...`,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to rotate JWT secret', error });
  }
};

/**
 * POST /api/projects/:projectId/jwt/finalize-rotation
 * Finalizes JWT rotation by removing previous secret
 */
export const finalizeJWTRotation = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const Project = (req as any).Project;
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is project owner/admin
    const projectUser = (req as any).user;
    if (projectUser.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can finalize JWT rotation' });
    }

    // Check if grace period has been set
    if (!project.jwt_config?.grace_period_until) {
      return res.status(400).json({
        message: 'No JWT rotation in progress',
      });
    }

    // Check if grace period has expired
    if (new Date() < project.jwt_config.grace_period_until) {
      const minutesRemaining = Math.ceil(
        (project.jwt_config.grace_period_until.getTime() - new Date().getTime()) /
          (1000 * 60)
      );
      return res.status(400).json({
        message: `Grace period still active. ${minutesRemaining} minutes remaining`,
      });
    }

    // Clear previous secret and grace period
    await Project.findByIdAndUpdate(projectId, {
      'jwt_config.previous_secret': null,
      'jwt_config.grace_period_until': null,
    });

    res.json({
      message: 'JWT secret rotation finalized',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to finalize JWT rotation', error });
  }
};
