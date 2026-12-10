import mongoose, { Schema, Document } from 'mongoose'

export interface ISubscription extends Document {
    platform_user_id: mongoose.Types.ObjectId | string
    plan_id: mongoose.Types.ObjectId | string
    status: 'active' | 'canceled' | 'past_due' | 'trialing'
    stripe_subscription_id: string
    stripe_customer_id: string
    current_period_start: Date
    current_period_end: Date
    cancel_at_period_end: boolean
}

const subscriptionSchema = new Schema(
    {
        platform_user_id: { type: Schema.Types.ObjectId, ref: 'PlatformUser', required: true, unique: true },
        plan_id: { type: Schema.Types.ObjectId, ref: 'Plan', required: true },
        status: {
            type: String,
            enum: ['active', 'canceled', 'past_due', 'trialing'],
            default: 'active'
        },
        stripe_subscription_id: { type: String },
        stripe_customer_id: { type: String },
        current_period_start: { type: Date, default: Date.now },
        current_period_end: { type: Date },
        cancel_at_period_end: { type: Boolean, default: false }
    },
    { timestamps: true }
)

const Subscription = mongoose.model<ISubscription>('Subscription', subscriptionSchema)

export default Subscription
