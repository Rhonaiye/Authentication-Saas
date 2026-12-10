import { Router } from 'express'
import { dualAuthMiddleware } from '@/project/middleware/projectAuthMiddleware'
import { marketplaceDataController } from '@/platform/controllers/marketplaceData.controller'
import { analyticsMiddleware } from '@/core/analyticsMiddleware'

const marketplaceRouter = Router()

/**
 * Marketplace Data Hub Routes
 * Protected by API Key or JWT.
 */

// List all data categories
marketplaceRouter.get(
    '/marketplace/data',
    analyticsMiddleware,
    dualAuthMiddleware,
    marketplaceDataController.listCategories
)

// List records in a category (with search/pagination)
marketplaceRouter.get(
    '/marketplace/data/:category',
    analyticsMiddleware,
    dualAuthMiddleware,
    marketplaceDataController.listRecords
)

// Get specific record by natural key
marketplaceRouter.get(
    '/marketplace/data/:category/:key',
    analyticsMiddleware,
    dualAuthMiddleware,
    marketplaceDataController.getRecord
)

export default marketplaceRouter
