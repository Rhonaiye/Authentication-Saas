import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IChatMessage extends Document {
  channel: string
  sender: mongoose.Types.ObjectId
  content: string
  attachments?: string[]
  edited_at?: Date
  deleted_at?: Date
  createdAt: Date
  updatedAt: Date
}

export interface IChannelSubscription extends Document {
  socketId: string
  userId: mongoose.Types.ObjectId
  channel: string
  subscribed_at: Date
  unsubscribed_at?: Date
}

export interface IOnlinePresence extends Document {
  userId: mongoose.Types.ObjectId
  projectId: mongoose.Types.ObjectId
  socketId: string
  lastSeen: Date
}

// ChatMessage Schema
const chatMessageSchema = new Schema<IChatMessage>({
  channel: {
    type: String,
    required: true,
    index: true,
    // e.g., "chat:room-123", "chat:project-abc:global"
  },
  sender: {
    type: Schema.Types.ObjectId,
    ref: 'ProjectUser',
    required: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
    minlength: 1,
    maxlength: 5000,
  },
  attachments: {
    type: [String],
    default: [],
    // URLs to files stored in S3
  },
  edited_at: Date, // null if message not edited
  deleted_at: Date, // null if not soft-deleted
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
})

// Index for efficient queries
chatMessageSchema.index({ channel: 1, createdAt: -1 })
chatMessageSchema.index({ sender: 1, createdAt: -1 })

// ChannelSubscription Schema (for audit trail and analytics)
const channelSubscriptionSchema = new Schema<IChannelSubscription>({
  socketId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'ProjectUser',
    required: true,
    index: true,
  },
  channel: {
    type: String,
    required: true,
    index: true,
  },
  subscribed_at: {
    type: Date,
    default: Date.now,
    index: true,
  },
  unsubscribed_at: Date,
})

// OnlinePresence Schema (auto-expires after 5 minutes)
const onlinePresenceSchema = new Schema<IOnlinePresence>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'ProjectUser',
    required: true,
    index: true,
  },
  projectId: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true,
  },
  socketId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  lastSeen: {
    type: Date,
    default: Date.now,
    index: true,
  },
})

// TTL index to auto-delete stale presence records (5 minutes)
onlinePresenceSchema.index({ lastSeen: 1 }, { expireAfterSeconds: 300 })

// Export model factory function
export function getChatMessageModel(projectDb: mongoose.Connection): Model<IChatMessage> {
  // Check if model already exists in the connection
  if (projectDb.models['ChatMessage']) {
    return projectDb.model<IChatMessage>('ChatMessage')
  }
  return projectDb.model<IChatMessage>('ChatMessage', chatMessageSchema)
}

export function getChannelSubscriptionModel(projectDb: mongoose.Connection): Model<IChannelSubscription> {
  if (projectDb.models['ChannelSubscription']) {
    return projectDb.model<IChannelSubscription>('ChannelSubscription')
  }
  return projectDb.model<IChannelSubscription>('ChannelSubscription', channelSubscriptionSchema)
}

export function getOnlinePresenceModel(projectDb: mongoose.Connection): Model<IOnlinePresence> {
  if (projectDb.models['OnlinePresence']) {
    return projectDb.model<IOnlinePresence>('OnlinePresence')
  }
  return projectDb.model<IOnlinePresence>('OnlinePresence', onlinePresenceSchema)
}
