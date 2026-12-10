import mongoose, { Schema } from 'mongoose'

export interface FieldDefinition {
  name: string
  type: 'string' | 'number' | 'boolean' | 'date' | 'text' | 'email' | 'enum' | 'array' | 'object' | 'reference' | 'file'
  displayName?: string
  description?: string
  required?: boolean
  default?: any
  unique?: boolean
  index?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  pattern?: string
  enum?: string[]
  items?: FieldDefinition
  properties?: Record<string, FieldDefinition>
  referencedModel?: string
  accept?: string[]
  maxSize?: number
  // Field-level access control
  readRoles?: string[]   // Roles that can read this field
  writeRoles?: string[]  // Roles that can write this field
  hidden?: boolean       // Hide from default responses
}

export interface RelationshipDefinition {
  name: string
  type: 'oneToOne' | 'oneToMany' | 'manyToMany'
  targetResource: string
  foreignKey?: string
  through?: string       // For manyToMany — junction collection name
  displayName?: string
}

export interface IResourceDefinition {
  _id?: string
  name: string
  displayName: string
  description?: string
  fields: FieldDefinition[]
  relationships?: RelationshipDefinition[]
  permissions?: {
    canCreate?: string[]
    canRead?: string[]
    canUpdate?: string[]
    canDelete?: string[]
  }
  // Row-level policies
  rowLevelSecurity?: {
    enabled: boolean
    ownerField?: string          // Field that stores the owner ID
    ownerOnly?: boolean          // Only owner can read/update/delete their own records
    teamField?: string           // Field that stores team/group ID
  }
  softDelete?: boolean           // Enable soft delete for this resource
  lookupField?: string           // Natural key field for simplified lookups (e.g. 'iso_code')
  owner?: string
  is_active?: boolean
}

export const validateFieldDefinition = (field: FieldDefinition): { valid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!field.name) {
    errors.push('Field name is required')
  }

  if (!field.type) {
    errors.push('Field type is required')
  }

  const validTypes = ['string', 'number', 'boolean', 'date', 'text', 'email', 'enum', 'array', 'object', 'reference', 'file']
  if (field.type && !validTypes.includes(field.type)) {
    errors.push(`Invalid field type: ${field.type}`)
  }

  if (field.type === 'enum' && (!field.enum || field.enum.length === 0)) {
    errors.push('Enum type requires enum array with at least one value')
  }

  if (field.type === 'reference' && !field.referencedModel) {
    errors.push('Reference type requires referencedModel')
  }

  if (field.type === 'array' && !field.items) {
    errors.push('Array type requires items field definition')
  }

  if (field.type === 'object' && !field.properties) {
    errors.push('Object type requires properties field definition')
  }

  if (field.minLength !== undefined && field.maxLength !== undefined && field.minLength > field.maxLength) {
    errors.push('minLength cannot be greater than maxLength')
  }

  if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
    errors.push('min cannot be greater than max')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

const buildFieldSchema = (field: FieldDefinition): any => {
  const schemaField: any = {}

  switch (field.type) {
    case 'string':
      schemaField.type = String
      if (field.minLength) schemaField.minlength = field.minLength
      if (field.maxLength) schemaField.maxlength = field.maxLength
      if (field.pattern) schemaField.match = new RegExp(field.pattern)
      break

    case 'text':
      schemaField.type = String
      break

    case 'email':
      schemaField.type = String
      schemaField.match = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      break

    case 'number':
      schemaField.type = Number
      if (field.min !== undefined) schemaField.min = field.min
      if (field.max !== undefined) schemaField.max = field.max
      break

    case 'boolean':
      schemaField.type = Boolean
      break

    case 'date':
      schemaField.type = Date
      break

    case 'enum':
      schemaField.type = String
      schemaField.enum = field.enum
      break

    case 'array':
      if (field.items) {
        const itemSchema = buildFieldSchema(field.items)
        schemaField.type = [itemSchema]
      } else {
        schemaField.type = [Schema.Types.Mixed]
      }
      break

    case 'object':
      if (field.properties) {
        const nestedSchema: any = {}
        Object.entries(field.properties).forEach(([propName, propDef]) => {
          nestedSchema[propName] = buildFieldSchema(propDef)
        })
        schemaField.type = new Schema(nestedSchema, { _id: false })
      } else {
        schemaField.type = Schema.Types.Mixed
      }
      break

    case 'reference':
      schemaField.type = Schema.Types.ObjectId
      if (field.referencedModel) {
        schemaField.ref = field.referencedModel
      }
      break

    case 'file':
      schemaField.type = {
        filename: String,
        mimetype: String,
        size: Number,
        uploadedAt: { type: Date, default: () => new Date() },
        url: String
      }
      break

    default:
      schemaField.type = Schema.Types.Mixed
  }

  if (field.required !== undefined) {
    schemaField.required = field.required
  }

  if (field.default !== undefined) {
    schemaField.default = field.default
  }

  if (field.unique) {
    schemaField.unique = true
  }

  if (field.index) {
    schemaField.index = true
  }

  return schemaField
}

export const buildSchemaFromDefinition = (resourceDef: IResourceDefinition): Record<string, any> => {
  const schemaDefinition: Record<string, any> = {}

  resourceDef.fields.forEach((field) => {
    schemaDefinition[field.name] = buildFieldSchema(field)
  })

  return schemaDefinition
}

export const buildMongooseSchema = (resourceDef: IResourceDefinition): mongoose.Schema => {
  const schemaDefinition = buildSchemaFromDefinition(resourceDef)

  // Add metadata fields for tracking
  schemaDefinition._createdBy = {
    type: Schema.Types.ObjectId,
    default: null,
    index: true
  }
  schemaDefinition._updatedBy = {
    type: Schema.Types.ObjectId,
    default: null
  }

  // Add soft delete fields if enabled
  if (resourceDef.softDelete) {
    schemaDefinition._deleted = {
      type: Boolean,
      default: false,
      index: true
    }
    schemaDefinition._deletedAt = {
      type: Date,
      default: null
    }
    schemaDefinition._deletedBy = {
      type: Schema.Types.ObjectId,
      default: null
    }
  }

  // Add row-level security owner tracking
  if (resourceDef.rowLevelSecurity?.enabled && resourceDef.rowLevelSecurity.ownerField) {
    const ownerField = resourceDef.rowLevelSecurity.ownerField
    if (!schemaDefinition[ownerField]) {
      schemaDefinition[ownerField] = {
        type: Schema.Types.ObjectId,
        index: true,
        default: null
      }
    }
  }

  const schema = new Schema(schemaDefinition, {
    timestamps: true,
    strict: true
  })

  // Add relationship virtual fields
  if (resourceDef.relationships) {
    resourceDef.relationships.forEach(rel => {
      if (rel.type === 'oneToMany') {
        schema.virtual(rel.name, {
          ref: rel.targetResource,
          localField: '_id',
          foreignField: rel.foreignKey || `${resourceDef.name}_id`
        })
      }
    })
    schema.set('toJSON', { virtuals: true })
    schema.set('toObject', { virtuals: true })
  }

  return schema
}
