import mongoose, { Document, Schema } from 'mongoose'

export interface IProject extends Document {
  name: string
  description?: string
  owner: mongoose.Types.ObjectId
  database_mode: 'managed' | 'external'
  api_key: string
  jwt_secret: string
  database_name?: string
  encrypted_external_uri?: string
  is_active: boolean
  settings?: {
    maxUsers?: number
    maxStorage?: number
    customDomain?: string
    notifications?: {
      resend_api_key?: string
      enabled_triggers?: string[]
    }
    security?: {
      rate_limit_window_ms?: number
      rate_limit_max_req?: number
      accessTokenExpiry?: string
      refreshTokenExpiry?: string
      require_email_verification?: boolean
      require_2fa?: boolean
      password_policy?: {
        min_length?: number
        require_numbers?: boolean
        require_symbols?: boolean
      }
      session_lifetime_minutes?: number
      max_sessions_per_user?: number
      lockout_policy?: {
        max_failed_attempts?: number
        lockout_duration_minutes?: number
      }
      ip_allowlist?: string[]
      geo_blocking?: string[]
      branding?: {
        logo_url?: string
        primary_color?: string
        accent_color?: string
        font_family?: string
      }
      hosted_ui?: {
        enabled: boolean
        allowed_redirect_urls: string[]
        default_redirect_url: string
        show_signup: boolean
        require_email_verification: boolean
        oauth_enabled?: boolean
        oauth_providers?: {
          google?: boolean
          github?: boolean
          microsoft?: boolean
          apple?: boolean
          discord?: boolean
          slack?: boolean
          linkedin?: boolean
          facebook?: boolean
          twitter?: boolean
          twitch?: boolean
          gitlab?: boolean
        }
      }
    }
  }
  createdAt: Date
  updatedAt: Date
}

const projectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: null
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'PlatformUser',
      required: true
    },
    database_mode: {
      type: String,
      enum: ['managed', 'external'],
      default: 'managed'
    },
    api_key: {
      type: String,
      unique: true,
      required: true
    },
    jwt_secret: {
      type: String,
      required: true
    },
    database_name: {
      type: String,
      default: null
    },
    encrypted_external_uri: {
      type: String,
      default: null
    },
    is_active: {
      type: Boolean,
      default: true
    },
    settings: {
      type: Schema.Types.Mixed,
      default: {
        security: {
          require_email_verification: false,
          require_2fa: false,
          password_policy: {
            min_length: 8,
            require_numbers: true,
            require_symbols: true
          },
          session_lifetime_minutes: 10080, // 7 days
          max_sessions_per_user: 5,
          lockout_policy: {
            max_failed_attempts: 5,
            lockout_duration_minutes: 15
          },
          ip_allowlist: [],
          geo_blocking: [],
          branding: {
            primary_color: '#000000',
            accent_color: '#3b82f6',
            font_family: 'Inter'
          },
          hosted_ui: {
            enabled: false,
            allowed_redirect_urls: [],
            default_redirect_url: '',
            show_signup: true,
            require_email_verification: false
          }
        }
      }
    }
  },
  { timestamps: true }
)

export default mongoose.model('Project', projectSchema)