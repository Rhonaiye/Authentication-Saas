import mongoose from 'mongoose'

const ApiKeySchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformUser',
      required: true
    },
    project_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null
    },
    key_hash: { type: String, required: true, unique: true },
    key_prefix: { type: String, required: true },
    name: { type: String, required: true },
    last_used_at: { type: Date, default: null },
    is_active: { type: Boolean, default: true }
  },
  { timestamps: true }
)

const ApiKey = mongoose.model('ApiKey', ApiKeySchema)

export default ApiKey
