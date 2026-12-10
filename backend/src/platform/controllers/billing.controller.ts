import { Request, Response } from 'express'
import Plan from '../models/plan'
import PlatformUser from '../models/platformUser'
import { AuthRequest } from '@/core/authMiddleware'

/**
 * List all active subscription plans.
 */
export const listPlans = async (req: Request, res: Response) => {
    try {
        const plans = await Plan.find({ is_active: true }).sort({ price_monthly: 1 })
        res.json({ plans })
    } catch (error) {
        console.error('Error listing plans:', error)
        res.status(500).json({ error: 'Failed to fetch plans' })
    }
}

/**
 * Get the current user's subscription details and usage.
 */
export const getCurrentSubscription = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized: No user ID found in token' });
            return;
        }

        const user = await PlatformUser.findById(userId).populate('subscription.plan')
        if (!user) {
            res.status(404).json({ error: 'User not found in database' })
            return
        }

        // Fallback if no subscription is set on the user document
        if (!user.subscription || !user.subscription.plan) {
            const defaultPlan = await Plan.findOne({ name: 'free' })
            const subscription = {
                plan: defaultPlan || {
                    name: 'free',
                    display_name: 'Free Starter',
                    limits: {
                        max_projects: 2,
                        max_resources_per_project: 15,
                        max_api_calls_monthly: 50000,
                        max_storage_bytes: 536870912
                    }
                },
                status: 'active',
                start_date: (user as any).createdAt || new Date()
            }
            res.json({ subscription })
            return
        }

        res.json({ subscription: user.subscription })
    } catch (error) {
        console.error('Error getting subscription:', error)
        res.status(500).json({ error: 'Internal server error while fetching subscription' })
    }
}

/**
 * Mock Checkout Session (Stripe would go here)
 */
export const createCheckoutSession = async (req: AuthRequest, res: Response) => {
    try {
        const { planId } = req.body
        const plan = await Plan.findById(planId)
        if (!plan) {
            res.status(404).json({ error: 'Plan not found' })
            return
        }

        // Mock response simulating a Stripe Checkout URL
        res.json({
            url: `https://checkout.stripe.com/pay/mock_session_${Math.random().toString(36).substring(7)}`,
            message: 'Redirecting to checkout...'
        })
    } catch (error) {
        res.status(500).json({ error: 'Failed to create checkout session' })
    }
}
