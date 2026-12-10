import { Response, NextFunction } from 'express'
import { AuthRequest } from './authMiddleware'
import Subscription from '@/platform/models/subscription'
import Plan, { IPlan } from '@/platform/models/plan'
import Project from '@/platform/models/project'
import UsageTracker from '@/platform/models/usageTracker'

/**
 * Middleware to enforce subscription plan limits.
 * Checks various limits (projects count, users per project, etc.) 
 */

export const checkPlanLimit = (limitKey: keyof IPlan['limits']) => {
    return async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
            const user = req.user
            if (!user) {
                res.status(401).json({ error: 'Unauthorized' })
                return
            }

            // Get user's subscription and plan
            const subscription = await Subscription.findOne({ platform_user_id: user.userId }).populate('plan_id')
            if (!subscription) {
                // Fallback to free plan if no subscription record
                const freePlan = await Plan.findOne({ name: 'free' })
                if (!freePlan) {
                    return next() // Should not happen if seeded
                }
                (subscription as any) = { plan_id: freePlan }
            }

            const plan = subscription ? (subscription.plan_id as unknown as IPlan) : null
            if (!plan) {
                return next()
            }
            const limit = plan.limits[limitKey]

            // Perform check based on limitKey
            switch (limitKey) {
                case 'max_projects': {
                    const projectCount = await Project.countDocuments({ owner: user.userId })
                    if (projectCount >= limit) {
                        res.status(403).json({
                            error: `Plan limit reached: You can only have ${limit} projects on the ${plan.display_name} plan.`
                        })
                        return
                    }
                    break
                }

                case 'max_api_calls_monthly': {
                    const projectId = req.params.projectId || req.params.id
                    if (projectId) {
                        const currentPeriod = new Date().toISOString().substring(0, 7)
                        const usage = await UsageTracker.findOne({ project_id: projectId, period: currentPeriod })
                        if (usage && usage.api_calls >= limit) {
                            res.status(403).json({
                                error: `Plan limit reached: This project has exceeded the ${limit} monthly API calls allowed on the ${plan.display_name} plan.`
                            })
                            return
                        }
                    }
                    break
                }

                case 'max_functions': {
                    const projectId = req.params.projectId || req.params.id
                    if (projectId) {
                        try {
                            const EdgeFunction = require('@/edge-functions/models/function').default
                            const functionCount = await EdgeFunction.countDocuments({
                                project_id: projectId,
                                is_active: true
                            })
                            if (functionCount >= limit) {
                                res.status(403).json({
                                    error: `Plan limit reached: You can only have ${limit} edge functions on the ${plan.display_name} plan.`
                                })
                                return
                            }
                        } catch (error) {
                            console.error('Error checking function limit:', error)
                        }
                    }
                    break
                }

                case 'max_monthly_function_invocations': {
                    const projectId = req.params.projectId || req.params.id
                    if (projectId) {
                        const currentPeriod = new Date().toISOString().substring(0, 7)
                        const usage = await UsageTracker.findOne({
                            project_id: projectId,
                            period: currentPeriod
                        })
                        if (usage && usage.function_invocations >= limit) {
                            res.status(403).json({
                                error: `Plan limit reached: This project has exceeded the ${limit} monthly function invocations allowed on the ${plan.display_name} plan.`
                            })
                            return
                        }
                    }
                    break
                }

                // Add more checks for storage, users, etc. as needed
            }

            next()
        } catch (error) {
            console.error('Plan enforcement error:', error)
            next() // Don't block on error, but log it
        }
    }
}
