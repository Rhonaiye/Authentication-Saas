import { Router } from 'express'
import {
    getProjectOpenApiSpec,
    getProjectSwaggerUI
} from '../controllers/explorer.controller'
import { exportProjectConfig } from '../controllers/util.controller'
import { dualAuthMiddleware } from '@/project/middleware/projectAuthMiddleware'

const explorerRouter = Router()

/**
 * API Explorer / Documentation Routes
 */

explorerRouter.get(
    '/projects/:projectId/docs',
    dualAuthMiddleware,
    getProjectSwaggerUI
)

explorerRouter.get(
    '/projects/:projectId/docs/openapi.json',
    dualAuthMiddleware,
    getProjectOpenApiSpec
)

explorerRouter.get(
    '/projects/:projectId/export',
    dualAuthMiddleware,
    exportProjectConfig
)

export default explorerRouter
