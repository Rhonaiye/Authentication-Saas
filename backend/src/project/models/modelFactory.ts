import mongoose from 'mongoose'
import {
  createProjectUserModel,
  createProjectMemberModel,
  createProjectRoleModel,
  createAuditLogModel,
  createFileModel,
  createResourceDefinitionModel,
  createWebhookModel,
  createWebhookDeliveryLogModel,
  createMessageModel,
  createNotificationModel,
  createEdgeFunctionModel,
  createSessionModel,
  createMagicLinkTokenModel,
  createTokenRevocationListModel,
  createSuspiciousActivityModel,
  createAuthCodeModel,
  createInvocationLogModel,
  createEmailTemplateModel
} from './baseModels'
import {
  createOAuthProviderModel,
  createOAuthStateModel
} from './oauthProvider'
import { buildMongooseSchema, IResourceDefinition } from '@/crud-generator/schema-builder'

let modelCounter = 0

export class ModelFactory {
  private modelCache: Map<string, any> = new Map()
  private connectionIds: Map<mongoose.Connection, string> = new Map()

  getConnectionId(connection: mongoose.Connection): string {
    if (!this.connectionIds.has(connection)) {
      this.connectionIds.set(connection, `connection_${++modelCounter}`)
    }
    return this.connectionIds.get(connection)!
  }

  registerModels(connection: mongoose.Connection): void {
    const connectionId = this.getConnectionId(connection)
    const cacheKey = `${connectionId}-models`

    if (this.modelCache.has(cacheKey)) {
      return
    }

    const models = {
      ProjectUser: createProjectUserModel(connection),
      ProjectMember: createProjectMemberModel(connection),
      ProjectRole: createProjectRoleModel(connection),
      AuditLog: createAuditLogModel(connection),
      File: createFileModel(connection),
      ResourceDefinition: createResourceDefinitionModel(connection),
      Webhook: createWebhookModel(connection),
      WebhookDeliveryLog: createWebhookDeliveryLogModel(connection),
      Message: createMessageModel(connection),
      Notification: createNotificationModel(connection),
      EdgeFunction: createEdgeFunctionModel(connection),
      Session: createSessionModel(connection),
      MagicLinkToken: createMagicLinkTokenModel(connection),
      TokenRevocationList: createTokenRevocationListModel(connection),
      SuspiciousActivity: createSuspiciousActivityModel(connection),
      AuthCode: createAuthCodeModel(connection),
      OAuthProvider: createOAuthProviderModel(connection),
      OAuthState: createOAuthStateModel(connection),
      FunctionInvocationLog: createInvocationLogModel(connection),
      EmailTemplate: createEmailTemplateModel(connection)
    }

    this.modelCache.set(cacheKey, models)
  }

  getModel(connection: mongoose.Connection, modelName: string): mongoose.Model<any> {
    const connectionId = this.getConnectionId(connection)
    const cacheKey = `${connectionId}-models`

    // Ensure models are registered
    if (!this.modelCache.has(cacheKey)) {
      this.registerModels(connection)
    }

    const models = this.modelCache.get(cacheKey)
    if (!models || !models[modelName]) {
      throw new Error(
        `Model ${modelName} not found. Ensure registerModels() was called.`
      )
    }

    return models[modelName]
  }

  getProjectUserModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'ProjectUser')
  }

  getProjectMemberModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'ProjectMember')
  }

  getProjectRoleModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'ProjectRole')
  }

  getAuditLogModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'AuditLog')
  }

  getFileModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'File')
  }

  getResourceDefinitionModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'ResourceDefinition')
  }

  getWebhookModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'Webhook')
  }

  getMessageModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'Message')
  }

  getNotificationModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'Notification')
  }

  getWebhookDeliveryLogModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'WebhookDeliveryLog')
  }

  getEdgeFunctionModel(connection: mongoose.Connection) {
    return this.getModel(connection, 'EdgeFunction')
  }

  getSessionModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'Session')
  }

  getMagicLinkTokenModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'MagicLinkToken')
  }

  getTokenRevocationListModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'TokenRevocationList')
  }

  getSuspiciousActivityModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'SuspiciousActivity')
  }

  getAuthCodeModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'AuthCode')
  }

  getInvocationLogModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'FunctionInvocationLog')
  }

  getOAuthProviderModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'OAuthProvider')
  }

  getOAuthStateModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'OAuthState')
  }

  getEmailTemplateModel(connection: mongoose.Connection): mongoose.Model<any> {
    return this.getModel(connection, 'EmailTemplate')
  }

  // Dynamic resource model support
  getDynamicModel(connection: mongoose.Connection, resourceName: string): mongoose.Model<any> | null {
    if (resourceName === 'users' || resourceName === 'user') {
      return this.getProjectUserModel(connection)
    }
    const connectionId = this.getConnectionId(connection)
    const cacheKey = `${connectionId}-dynamic-${resourceName}`
    return this.modelCache.get(cacheKey) || null
  }

  getOrCreateDynamicModel(
    connection: mongoose.Connection,
    resourceDef: IResourceDefinition
  ): mongoose.Model<any> {
    if (resourceDef.name === 'users' || resourceDef.name === 'user') {
      return this.getProjectUserModel(connection)
    }
    const connectionId = this.getConnectionId(connection)
    const cacheKey = `${connectionId}-dynamic-${resourceDef.name}`

    // Return from cache if exists
    if (this.modelCache.has(cacheKey)) {
      return this.modelCache.get(cacheKey)
    }

    // Build schema and create model
    const mongooseSchema = buildMongooseSchema(resourceDef)
    const modelName = resourceDef.name.charAt(0).toUpperCase() + resourceDef.name.slice(1)

    // Check if model already exists on connection
    if (connection.models[modelName]) {
      const model = connection.models[modelName]
      this.modelCache.set(cacheKey, model)
      return model
    }

    const model = connection.model(
      modelName,
      mongooseSchema,
      resourceDef.name.toLowerCase()
    )

    // Cache it
    this.modelCache.set(cacheKey, model)

    return model
  }

  registerDynamicResources(
    connection: mongoose.Connection,
    resourceDefinitions: IResourceDefinition[]
  ): void {
    resourceDefinitions.forEach((resourceDef) => {
      this.getOrCreateDynamicModel(connection, resourceDef)
    })
  }

  clearCache(): void {
    this.modelCache.clear()
  }
}

// Global singleton instance
let modelFactory: ModelFactory | null = null

export const getModelFactory = (): ModelFactory => {
  if (!modelFactory) {
    modelFactory = new ModelFactory()
  }
  return modelFactory
}
