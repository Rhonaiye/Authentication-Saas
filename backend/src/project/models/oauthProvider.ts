import mongoose, { Schema } from 'mongoose';

export const createOAuthProviderModel = (connection: mongoose.Connection) => {

  const oauthProviderSchema = new Schema(
    {
      provider: {
        type: String,
        enum: [
          'github', 'google', 'microsoft', 'gitlab',
          'discord', 'slack', 'linkedin', 'apple',
          'twitter', 'facebook', 'twitch',
        ],
        required: true,
      },
      project_id: {
        type: Schema.Types.ObjectId,
        ref: 'Project',
        required: true,
      },
      client_id: {
        type: String,
        required: true,
      },
      client_secret: {
        type: String,
        required: true,
        select: false, // Don't return in queries by default
      },
      redirect_uri: {
        type: String,
      },
      scopes: {
        type: [String],
        default: ['user:email'],
      },
      is_enabled: {
        type: Boolean,
        default: true,
      },
    },
    {
      timestamps: true,
      collection: 'oauth_providers',
    }
  );

  // Unique constraint: one provider per project
  oauthProviderSchema.index({ provider: 1, project_id: 1 }, { unique: true });

  return connection.model('OAuthProvider', oauthProviderSchema);
};

export const createOAuthStateModel = (connection: mongoose.Connection) => {
  const oauthStateSchema = new Schema(
    {
      state: {
        type: String,
        required: true,
        unique: true,
        index: true,
      },
      provider: {
        type: String,
        enum: [
          'github', 'google', 'microsoft', 'gitlab',
          'discord', 'slack', 'linkedin', 'apple',
          'twitter', 'facebook', 'twitch',
        ],
        required: true,
      },
      project_id: {
        type: Schema.Types.ObjectId,
        ref: 'Project',
        required: true,
      },
      redirect_uri: {
        type: String, // The final destination URI for the user after login
        required: true,
      },
      callback_uri: {
        type: String, // The callback URI sent to the OAuth provider
      },
      code_challenge: {
        type: String,
      },
      expires_at: {
        type: Date,
        required: true,
        index: { expireAfterSeconds: 0 }, // Auto-delete expired states
      },
    },
    {
      timestamps: true,
      collection: 'oauth_states',
    }
  );

  return connection.model('OAuthState', oauthStateSchema);
};
