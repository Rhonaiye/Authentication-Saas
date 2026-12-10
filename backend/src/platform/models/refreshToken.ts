import mongoose from 'mongoose'

const RefreshTokenSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformUser',
      required: true
    },
    token_hash: { type: String, required: true, unique: true },
    expires_at: { type: Date, required: true }
  },
  { timestamps: true }
)

const RefreshToken = mongoose.model('RefreshToken', RefreshTokenSchema)

export default RefreshToken
