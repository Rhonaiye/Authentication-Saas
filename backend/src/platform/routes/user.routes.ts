import { Router } from 'express'
import {
  getPlatformUserProfile,
  updatePlatformUserProfile,
  changePlatformUserPassword,
  getPlatformUserLogs
} from '../controllers/user.controller'
import { authMiddleware } from '@/core/authMiddleware'

const userRouter = Router()

// All user routes require authentication
userRouter.get('/users/profile', authMiddleware, getPlatformUserProfile)
userRouter.put('/users/profile', authMiddleware, updatePlatformUserProfile)
userRouter.post('/users/change-password', authMiddleware, changePlatformUserPassword)
userRouter.get('/users/logs', authMiddleware, getPlatformUserLogs)

export default userRouter
