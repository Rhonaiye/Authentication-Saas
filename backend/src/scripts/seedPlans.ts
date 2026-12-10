import mongoose from 'mongoose'
import Plan from '../platform/models/plan'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.join(__dirname, '../../.env') })

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cloudspak'

const plans = [
    {
        name: 'free',
        display_name: 'Free Starter',
        description: 'Perfect for small projects and hobbyists.',
        limits: {
            max_projects: 1,
            max_users_per_project: 5,
            max_api_calls_monthly: 10000,
            max_storage_bytes: 104857600, // 100MB
            max_resources_per_project: 10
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
            max_projects: 5,
            max_users_per_project: 50,
            max_api_calls_monthly: 1000000,
            max_storage_bytes: 10737418240, // 10GB
            max_resources_per_project: 50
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
            max_users_per_project: 1000,
            max_api_calls_monthly: 100000000,
            max_storage_bytes: 1099511627776, // 1TB
            max_resources_per_project: 500
        },
        price_monthly: 499,
        currency: 'usd',
        overage_price: 0.05,
        overage_unit: 10000,
        stripe_price_id: 'price_enterprise_placeholder',
        is_active: true
    }
]

async function seedPlans() {
    try {
        await mongoose.connect(MONGODB_URI)
        console.log('Connected to MongoDB for seeding plans...')

        for (const planData of plans) {
            await Plan.findOneAndUpdate(
                { name: planData.name },
                planData,
                { upsert: true, new: true }
            )
            console.log(`Seeded plan: ${planData.display_name}`)
        }

        console.log('Seeding completed successfully!')
        process.exit(0)
    } catch (error) {
        console.error('Error seeding plans:', error)
        process.exit(1)
    }
}

seedPlans()
