import { Request, Response } from 'express'
import crypto from 'crypto'
import PlatformUser from '../models/platformUser'
import RefreshToken from '../models/refreshToken'
import {
  hashPlatformUserPassword,
  comparePlatformUserPassword
} from '@/utils/hash'
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '@/utils/jwt'
import { sendVerificationEmail, sendPasswordResetEmail } from '@/utils/emailService'
import { logPlatformAction } from '@/utils/auditService'

const registerPlatformUser = async (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body
  console.log('Registration attempt:', { name, email, password: '***', phone })

  try {
    if (!name || !email || !password) {
      console.log('Registration failed: Missing fields')
      res
        .status(400)
        .json({ error: 'Missing required fields: name, email, password' })
      return
    }

    const existingUser = await PlatformUser.findOne({ email })
    if (existingUser) {
      console.log('Registration failed: User exists')
      res.status(400).json({ error: 'User with this email already exists' })
      return
    }

    const emailVerificationToken = crypto.randomBytes(32).toString('hex')

    const newUser = new PlatformUser({
      name,
      email,
      password_hash: await hashPlatformUserPassword(password),
      phone,
      is_verified: true, // Auto-verify for better onboarding as requested
      email_verification_token: emailVerificationToken
    })

    await newUser.save()

    // Log registration
    await logPlatformAction({
      actor: newUser._id.toString(),
      action: 'register',
      resource: 'PlatformUser',
      resourceId: newUser._id.toString(),
      details: { email: newUser.email },
      ip: req.ip
    })

    // Generate tokens for immediate login
    const accessToken = generateAccessToken(
      newUser._id.toString(),
      newUser.email,
      newUser.role
    )
    const refreshToken = generateRefreshToken(newUser._id.toString())
    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex')

    await new RefreshToken({
      user_id: newUser._id,
      token_hash: refreshTokenHash,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }).save()

    newUser.refresh_token_hash = refreshTokenHash
    await newUser.save()

    try {
      if (process.env.NODE_ENV === 'production') {
        await sendVerificationEmail(email, emailVerificationToken)
      }
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError)
    }

    res.status(201).json({
      message: 'User registered successfully.',
      accessToken,
      refreshToken,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        is_verified: newUser.is_verified
      }
    })
  } catch (error) {
    console.error('Error registering user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const loginPlatformUser = async (req: Request, res: Response) => {
  const { email, password } = req.body

  try {
    if (!email || !password) {
      res.status(400).json({ error: 'Missing required fields: email, password' })
      return
    }

    const user = await PlatformUser.findOne({ email })
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const isPasswordValid = await comparePlatformUserPassword(
      password,
      user.password_hash
    )
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const accessToken = generateAccessToken(
      user._id.toString(),
      user.email,
      user.role
    )
    const refreshToken = generateRefreshToken(user._id.toString())
    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex')

    await new RefreshToken({
      user_id: user._id,
      token_hash: refreshTokenHash,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }).save()

    user.last_login = new Date()
    user.refresh_token_hash = refreshTokenHash
    await user.save()

    // Log login
    await logPlatformAction({
      actor: user._id.toString(),
      action: 'login',
      resource: 'PlatformUser',
      resourceId: user._id.toString(),
      details: { email: user.email },
      ip: req.ip
    })

    res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified
      }
    })
  } catch (error) {
    console.error('Error logging in user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const logoutPlatformUser = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    await RefreshToken.deleteMany({ user_id: user.userId })

    const platformUser = await PlatformUser.findById(user.userId)
    if (platformUser) {
      platformUser.refresh_token_hash = null
      await platformUser.save()
    }

    // Log logout
    await logPlatformAction({
      actor: user.userId,
      action: 'logout',
      resource: 'PlatformUser',
      resourceId: user.userId,
      ip: req.ip
    })

    res.json({ message: 'Logout successful' })
  } catch (error) {
    console.error('Error logging out user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const refreshAccessToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token is required' })
      return
    }

    const decoded = verifyRefreshToken(refreshToken)

    const user = await PlatformUser.findById(decoded.userId)
    if (!user) {
      res.status(401).json({ error: 'User not found' })
      return
    }

    const accessToken = generateAccessToken(
      user._id.toString(),
      user.email,
      user.role
    )

    res.json({
      message: 'Token refreshed successfully',
      accessToken
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Invalid refresh token'
    res.status(401).json({ error: message })
  }
}

const verifyEmail = async (req: Request, res: Response) => {
  try {
    const { token } = req.body

    if (!token) {
      res.status(400).json({ error: 'Verification token is required' })
      return
    }

    const user = await PlatformUser.findOne({
      email_verification_token: token
    })

    if (!user) {
      res.status(400).json({ error: 'Invalid verification token' })
      return
    }

    user.is_verified = true
    user.email_verified_at = new Date()
    user.email_verification_token = null
    await user.save()

    // Log email verification
    await logPlatformAction({
      actor: user._id.toString(),
      action: 'email_verified',
      resource: 'PlatformUser',
      resourceId: user._id.toString(),
      details: { email: user.email },
      ip: req.ip
    })

    res.json({ message: 'Email verified successfully' })
  } catch (error) {
    console.error('Error verifying email:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    const { email } = req.body

    if (!email) {
      res.status(400).json({ error: 'Email is required' })
      return
    }

    const user = await PlatformUser.findOne({ email })

    if (!user) {
      res.json({
        message:
          'If this email exists, a password reset link has been sent.'
      })
      return
    }

    const passwordResetToken = crypto.randomBytes(32).toString('hex')
    user.password_reset_token = passwordResetToken
    user.password_reset_expires_at = new Date(Date.now() + 60 * 60 * 1000)
    await user.save()

    // Log password reset request
    await logPlatformAction({
      actor: user._id.toString(),
      action: 'password_reset_request',
      resource: 'PlatformUser',
      resourceId: user._id.toString(),
      details: { email: user.email },
      ip: req.ip
    })

    try {
      await sendPasswordResetEmail(email, passwordResetToken)
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError)
    }

    res.json({
      message: 'If this email exists, a password reset link has been sent.'
    })
  } catch (error) {
    console.error('Error requesting password reset:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const confirmPasswordReset = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body

    if (!token || !newPassword) {
      res
        .status(400)
        .json({ error: 'Token and new password are required' })
      return
    }

    const user = await PlatformUser.findOne({
      password_reset_token: token
    })

    if (!user) {
      res.status(400).json({ error: 'Invalid or expired reset token' })
      return
    }

    if (
      !user.password_reset_expires_at ||
      user.password_reset_expires_at < new Date()
    ) {
      res.status(400).json({ error: 'Reset token has expired' })
      return
    }

    user.password_hash = await hashPlatformUserPassword(newPassword)
    user.password_reset_token = null
    user.password_reset_expires_at = null
    await user.save()

    // Log password reset confirmation
    await logPlatformAction({
      actor: user._id.toString(),
      action: 'password_reset_confirm',
      resource: 'PlatformUser',
      resourceId: user._id.toString(),
      details: { email: user.email },
      ip: req.ip
    })

    res.json({ message: 'Password reset successfully' })
  } catch (error) {
    console.error('Error confirming password reset:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export {
  registerPlatformUser,
  loginPlatformUser,
  logoutPlatformUser,
  refreshAccessToken,
  verifyEmail,
  requestPasswordReset,
  confirmPasswordReset
}