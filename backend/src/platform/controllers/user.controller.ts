import { Response } from 'express'
import PlatformUser from '../models/platformUser'
import {
  hashPlatformUserPassword,
  comparePlatformUserPassword
} from '@/utils/hash'
import { AuthRequest } from '@/core/authMiddleware'
import PlatformAuditLog from '../models/platformAuditLog'

const getPlatformUserProfile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const platformUser = await PlatformUser.findById(user.userId)

    if (!platformUser) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    res.json({
      user: {
        id: platformUser._id,
        name: platformUser.name,
        email: platformUser.email,
        phone: platformUser.phone,
        role: platformUser.role,
        is_verified: platformUser.is_verified,
        metadata: platformUser.metadata,
        createdAt: platformUser.createdAt,
        lastLogin: platformUser.last_login
      }
    })
  } catch (error) {
    console.error('Error getting user profile:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const updatePlatformUserProfile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { name, phone, metadata } = req.body

    const platformUser = await PlatformUser.findById(user.userId)

    if (!platformUser) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    if (name) platformUser.name = name
    if (phone !== undefined) platformUser.phone = phone
    if (metadata) platformUser.metadata = metadata

    await platformUser.save()

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: platformUser._id,
        name: platformUser.name,
        email: platformUser.email,
        phone: platformUser.phone,
        role: platformUser.role,
        is_verified: platformUser.is_verified,
        metadata: platformUser.metadata
      }
    })
  } catch (error) {
    console.error('Error updating user profile:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const changePlatformUserPassword = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        error: 'Current password and new password are required'
      })
      return
    }

    const platformUser = await PlatformUser.findById(user.userId)

    if (!platformUser) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const isPasswordValid = await comparePlatformUserPassword(
      currentPassword,
      platformUser.password_hash
    )

    if (!isPasswordValid) {
      res.status(401).json({ error: 'Current password is incorrect' })
      return
    }

    platformUser.password_hash = await hashPlatformUserPassword(newPassword)
    await platformUser.save()

    res.json({ message: 'Password changed successfully' })
  } catch (error) {
    console.error('Error changing password:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

const getPlatformUserLogs = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user

    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const limit = parseInt(req.query.limit as string) || 50
    const skip = parseInt(req.query.skip as string) || 0

    const logs = await PlatformAuditLog.find({ actor: user.userId })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)

    const total = await PlatformAuditLog.countDocuments({ actor: user.userId })

    res.json({
      logs,
      pagination: {
        total,
        skip,
        limit
      }
    })
  } catch (error) {
    console.error('Error getting user logs:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export {
  getPlatformUserProfile,
  updatePlatformUserProfile,
  changePlatformUserPassword,
  getPlatformUserLogs
}
