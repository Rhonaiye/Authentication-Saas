import mongoose, { Schema, Document } from 'mongoose'

export interface IPlan extends Document {
    name: string // 'free', 'pro', 'enterprise'
    display_name: string
    description: string
    limits: {
        max_projects: number
        max_users_per_project: number
        max_api_calls_monthly: number
        max_storage_bytes: number
        max_resources_per_project: number
    }
    price_monthly: number
    currency: string
    overage_price: number // Price per overage unit
    overage_unit: number // Number of requests per overage price (e.g., 10000)
    stripe_price_id: string
    is_active: boolean
}

const planSchema = new Schema(
    {
        name: { type: String, required: true, unique: true },
        display_name: { type: String, required: true },
        description: { type: String },
        limits: {
            max_projects: { type: Number, default: 1 },
            max_users_per_project: { type: Number, default: 5 },
            max_api_calls_monthly: { type: Number, default: 10000 },
            max_storage_bytes: { type: Number, default: 104857600 }, // 100MB
            max_resources_per_project: { type: Number, default: 10 }
        },
        price_monthly: { type: Number, default: 0 },
        currency: { type: String, default: 'usd' },
        overage_price: { type: Number, default: 0 },
        overage_unit: { type: Number, default: 10000 },
        stripe_price_id: { type: String },
        is_active: { type: Boolean, default: true }
    },
    { timestamps: true }
)

const Plan = mongoose.model<IPlan>('Plan', planSchema)

export default Plan
