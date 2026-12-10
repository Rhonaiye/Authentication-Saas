import { Router } from 'express'
import multer from 'multer'
import {
    uploadProjectFile,
    listProjectFiles,
    deleteProjectFile
} from '../controllers/file.controller'
import { dualAuthMiddleware } from '@/project/middleware/projectAuthMiddleware'
import { heavyOpsLimiter } from '@/core/rateLimiters'

const fileRouter = Router()

// Configure multer for memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
})

/**
 * File management routes (require project access via dualAuthMiddleware)
 */

fileRouter.post(
    '/projects/:projectId/files/upload',
    dualAuthMiddleware,
    heavyOpsLimiter,
    upload.single('file'),
    uploadProjectFile
)

fileRouter.get(
    '/projects/:projectId/files',
    dualAuthMiddleware,
    listProjectFiles
)

fileRouter.delete(
    '/projects/:projectId/files/:fileId',
    dualAuthMiddleware,
    deleteProjectFile
)

export default fileRouter
