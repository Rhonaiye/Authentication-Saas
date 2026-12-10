import { Router } from 'express'
import {
    listPlans,
    getCurrentSubscription,
    createCheckoutSession
} from '../controllers/billing.controller'
import { authMiddleware } from '@/core/authMiddleware'

const billingRouter = Router()

billingRouter.get('/billing/plans', listPlans)
billingRouter.get('/billing/subscription', authMiddleware, getCurrentSubscription)
billingRouter.post('/billing/checkout', authMiddleware, createCheckoutSession)

export default billingRouter
