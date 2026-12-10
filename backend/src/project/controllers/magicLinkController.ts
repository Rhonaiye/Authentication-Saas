import { Request, Response } from 'express';
import { generateMagicLinkToken, verifyMagicLinkToken, formatMagicLink } from '../../utils/magicLinkService';
import { generateProjectAccessToken, generateProjectRefreshToken } from '../../utils/projectJwt';

/**
 * POST /api/projects/:projectId/auth/request-magic-link
 * Requests a magic link for passwordless login
 */
export const requestMagicLink = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { email, redirectUri } = req.body;

    if (!email || !redirectUri) {
      return res.status(400).json({ message: 'Email and redirectUri required' });
    }

    const ProjectUser = (req as any).ProjectUser;
    const MagicLinkToken = (req as any).MagicLinkToken;

    // Find user
    const user = await ProjectUser.findOne({ email });

    if (!user) {
      // For security, don't reveal if user exists
      return res.json({ message: 'Check your email for a login link' });
    }

    // Generate magic link token
    const magicToken = generateMagicLinkToken();

    // Store in database
    await MagicLinkToken.create({
      user_id: user._id,
      project_id: projectId,
      token_hash: magicToken.hash,
      redirect_uri: redirectUri,
      expires_at: magicToken.expiresAt,
      is_used: false,
    });

    // Format magic link
    const magicLink = formatMagicLink(
      process.env.FRONTEND_URL || 'http://localhost:3000',
      magicToken.token,
      projectId
    );

    // TODO: Send email with magic link
    // await emailService.sendMagicLink(email, magicLink);

    res.json({ message: 'Check your email for a login link' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to request magic link', error });
  }
};

/**
 * POST /api/projects/:projectId/auth/verify-magic-link
 * Verifies magic link token and logs in user
 */
export const verifyMagicLink = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Token required' });
    }

    const MagicLinkToken = (req as any).MagicLinkToken;
    const ProjectUser = (req as any).ProjectUser;

    // Find token record
    const magicLinkRecord = await MagicLinkToken.findOne({
      project_id: projectId,
    }).sort({ created_at: -1 });

    if (!magicLinkRecord) {
      return res.status(400).json({ message: 'Invalid token' });
    }

    // Check if already used
    if (magicLinkRecord.is_used) {
      return res.status(400).json({ message: 'Token already used' });
    }

    // Check expiry
    if (new Date() > magicLinkRecord.expires_at) {
      return res.status(400).json({ message: 'Token expired' });
    }

    // Verify token hash
    const isValid = verifyMagicLinkToken(token, magicLinkRecord.token_hash);
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid token' });
    }

    // Mark as used
    await MagicLinkToken.findByIdAndUpdate(magicLinkRecord._id, {
      is_used: true,
    });

    // Get user
    const user = await ProjectUser.findById(magicLinkRecord.user_id);
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    // Generate tokens
    const accessToken = generateProjectAccessToken(
      user._id.toString(),
      user.email,
      user.role,
      projectId
    );

    const refreshToken = generateProjectRefreshToken(user._id.toString());

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify magic link', error });
  }
};
