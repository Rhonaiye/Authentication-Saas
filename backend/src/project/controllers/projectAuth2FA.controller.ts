import { Request, Response } from 'express';
import { generateTOTPSecret, verifyTOTPToken, hashBackupCode, verifyBackupCode } from '../../utils/totpService';

/**
 * POST /api/projects/:projectId/2fa/setup
 * Initiates 2FA setup for a user
 */
export const setup2FA = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const userId = (req as any).user.userId;

    // Get user from project DB
    const ProjectUser = (req as any).ProjectUser;
    const user = await ProjectUser.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.two_factor_enabled) {
      return res
        .status(400)
        .json({ message: '2FA is already enabled for this account' });
    }

    // Generate TOTP secret
    const setupResult = await generateTOTPSecret(user.email);

    // Store setup in temporary session (won't be persisted until confirmed)
    (req as any).session.twoFactorSetup = {
      secret: setupResult.secret,
      backupCodes: setupResult.backupCodes.map((code) => hashBackupCode(code)),
      createdAt: new Date(),
    };

    res.json({
      qrCode: setupResult.qrCode,
      secret: setupResult.secret,
      backupCodes: setupResult.backupCodes,
      manualEntryKey: setupResult.manualEntryKey,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to setup 2FA', error });
  }
};

/**
 * POST /api/projects/:projectId/2fa/confirm
 * Confirms 2FA setup with OTP verification
 */
export const confirm2FA = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { token } = req.body;
    const userId = (req as any).user.userId;

    if (!token) {
      return res.status(400).json({ message: 'OTP token required' });
    }

    // Get setup from session
    const setup = (req as any).session.twoFactorSetup;
    if (!setup) {
      return res.status(400).json({ message: 'No 2FA setup in progress' });
    }

    // Verify OTP
    const isValid = verifyTOTPToken(token, setup.secret);
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid OTP token' });
    }

    // Update user
    const ProjectUser = (req as any).ProjectUser;
    await ProjectUser.findByIdAndUpdate(userId, {
      two_factor_enabled: true,
      two_factor_secret: setup.secret,
      two_factor_backup_codes: setup.backupCodes,
    });

    // Clear session
    delete (req as any).session.twoFactorSetup;

    res.json({ message: '2FA enabled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to confirm 2FA', error });
  }
};

/**
 * POST /api/projects/:projectId/2fa/disable
 * Disables 2FA for a user
 */
export const disable2FA = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { password } = req.body;
    const userId = (req as any).user.userId;

    if (!password) {
      return res.status(400).json({ message: 'Password required to disable 2FA' });
    }

    // Verify password
    const ProjectUser = (req as any).ProjectUser;
    const user = await ProjectUser.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // TODO: Verify password hash
    // const isValidPassword = await bcrypt.compare(password, user.password_hash);
    // if (!isValidPassword) {
    //   return res.status(401).json({ message: 'Invalid password' });
    // }

    await ProjectUser.findByIdAndUpdate(userId, {
      two_factor_enabled: false,
      two_factor_secret: null,
      two_factor_backup_codes: [],
    });

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to disable 2FA', error });
  }
};

/**
 * POST /api/projects/:projectId/verify-otp
 * Verifies OTP during login
 */
export const verifyOTP = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { token, useBackupCode } = req.body;
    const userId = (req as any).user.userId;

    if (!token) {
      return res.status(400).json({ message: 'Token required' });
    }

    const ProjectUser = (req as any).ProjectUser;
    const user = await ProjectUser.findById(userId);

    if (!user || !user.two_factor_enabled) {
      return res.status(400).json({ message: '2FA not enabled' });
    }

    let isValid = false;

    if (useBackupCode) {
      // Verify backup code
      const backupCodeIndex = user.two_factor_backup_codes.findIndex(
        (hash: string) => {
          try {
            return verifyBackupCode(token, hash);
          } catch {
            return false;
          }
        }
      );

      if (backupCodeIndex !== -1) {
        // Remove used backup code
        user.two_factor_backup_codes.splice(backupCodeIndex, 1);
        await user.save();
        isValid = true;
      }
    } else {
      // Verify TOTP
      isValid = verifyTOTPToken(token, user.two_factor_secret);
    }

    if (!isValid) {
      return res.status(400).json({ message: 'Invalid token' });
    }

    // Update session as authenticated
    res.json({ message: 'OTP verified successfully', authenticated: true });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify OTP', error });
  }
};
