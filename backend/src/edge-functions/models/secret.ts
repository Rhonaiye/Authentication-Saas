import mongoose, { Schema, Document } from 'mongoose'

export interface IFunctionSecret extends Document {
  project_id: mongoose.Types.ObjectId | string
  name: string
  value_encrypted: string
  iv: string
  description?: string
  created_at: Date
  updated_at: Date
  last_used_at?: Date
  is_active: boolean
}

const functionSecretSchema = new Schema(
  {
    project_id: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    name: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^[A-Z_][A-Z0-9_]*$/.test(v),
        message: 'Secret name must start with letter or underscore and contain only uppercase letters, numbers, and underscores'
      }
    },
    value_encrypted: {
      type: String,
      required: true
    },
    iv: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: null
    },
    last_used_at: {
      type: Date,
      default: null
    },
    is_active: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    }
  }
)

// Unique index: project_id + name
functionSecretSchema.index({ project_id: 1, name: 1 }, { unique: true })

// Index for listing secrets per project
functionSecretSchema.index({ project_id: 1, is_active: 1 })

const FunctionSecret = mongoose.model<IFunctionSecret>('FunctionSecret', functionSecretSchema)

export default FunctionSecret
