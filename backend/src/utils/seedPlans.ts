import mongoose from 'mongoose'
import dotenv from 'dotenv'
import Plan from '../platform/models/plan'

dotenv.config()

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cloudspak'

const plans = [
    {
        name: 'free',
        display_name: 'Free Starter',
        description: 'Perfect for small projects and hobbyists.',
        limits: {
            max_projects: 2,
            max_resources_per_project: 15,
            max_users_per_project: 10,
            max_api_calls_monthly: 50000,
            max_storage_bytes: 536870912 // 500MB
        },
        price_monthly: 0,
        currency: 'usd',
        overage_price: 0,
        overage_unit: 10000,
        is_active: true
    },
    {
        name: 'pro',
        display_name: 'Pro Builder',
        description: 'For growing applications that need more power.',
        limits: {
            max_projects: 10,
            max_resources_per_project: 50,
            max_users_per_project: 100,
            max_api_calls_monthly: 1000000,
            max_storage_bytes: 10737418240 // 10GB
        },
        price_monthly: 29,
        currency: 'usd',
        overage_price: 0.1,
        overage_unit: 10000,
        stripe_price_id: 'price_pro_placeholder',
        is_active: true
    },
    {
        name: 'enterprise',
        display_name: 'Enterprise',
        description: 'Unlimited scale and dedicated support for large organizations.',
        limits: {
            max_projects: 100,
            max_resources_per_project: 500,
            max_users_per_project: 1000,
            max_api_calls_monthly: 100000000,
            max_storage_bytes: 1099511627776 // 1TB
        },
        price_monthly: 499,
        currency: 'usd',
        overage_price: 0.05,
        overage_unit: 10000,
        stripe_price_id: 'price_enterprise_placeholder',
        is_active: true
    }
]

const seedPlans = async () => {
    try {
        await mongoose.connect(MONGODB_URI)
        console.log('Connected to MongoDB for plan seeding...')

        for (const planData of plans) {
            await Plan.findOneAndUpdate(
                { name: planData.name },
                planData,
                { upsert: true, new: true, setDefaultsOnInsert: true }
            )
            console.log(`Seeded plan: ${planData.display_name}`)
        }

        console.log('All plans seeded successfully!')
        process.exit(0)
    } catch (error) {
        console.error('Plan seeding error:', error)
        process.exit(1)
    }
}

seedPlans()
