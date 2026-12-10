
import mongoose from "mongoose";


const PlatformUserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: true },
  phone: { type: String, default: null },
  is_verified: { type: Boolean, default: false },
  role: { type: String, enum: ["admin", "user"], default: "user" },
  locale: { type: String, default: 'en' },
  currency_preference: { type: String, default: 'NGN' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  refresh_token_hash: { type: String, default: null },
  email_verification_token: { type: String, default: null },
  email_verified_at: { type: Date, default: null },
  password_reset_token: { type: String, default: null },
  password_reset_expires_at: { type: Date, default: null },
  last_login: { type: Date, default: null },
  subscription: {
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
    status: { type: String, enum: ['active', 'past_due', 'canceled', 'incomplete'], default: 'active' },
    start_date: { type: Date },
    stripe_subscription_id: { type: String },
    stripe_customer_id: { type: String },
  },
}, { timestamps: true });


const PlatformUser = mongoose.model("PlatformUser", PlatformUserSchema);


export default PlatformUser