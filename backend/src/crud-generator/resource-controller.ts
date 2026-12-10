import { Response } from 'express'
import mongoose from 'mongoose'
import { AuthRequest } from '@/core/authMiddleware'
import { IResourceDefinition, FieldDefinition } from './schema-builder'
import { dispatchWebhook } from '@/utils/webhookService'
import { hashPlatformUserPassword } from '@/utils/hash'

/**
 * DynamicResourceController
 * A generic, highly dynamic CRUD controller for any resource definition.
 * Supports Row-Level Security (RLS), Soft Delete, Field-level RBAC, and Impersonation.
 */
export class DynamicResourceController {
  constructor(
    private resourceName: string,
    private model: mongoose.Model<any>,
    private resourceDef: IResourceDefinition,
    private auditLogModel: mongoose.Model<any>,
    private webhookModel: mongoose.Model<any>,
    private deliveryLogModel: mongoose.Model<any>
  ) { }

  /**
   * Helper to get effective user context (handles admin impersonation)
   */
  private getEffectiveContext(req: AuthRequest) {
    const userRole = req.user?.role || 'guest'
    let userId = req.user?.userId
    let role = userRole

    const testUserId = req.header('X-Test-User-Id')
    if (testUserId && userRole === 'admin') {
      userId = testUserId
      role = 'user' // Force user role to trigger policy checks
    }

    return { userId, role, actualRole: userRole }
  }

  /**
   * Create a new record
   */
  createRecord = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role, actualRole } = this.getEffectiveContext(req)

      if (!this.checkPermission(role, 'canCreate')) {
        res.status(403).json({ error: 'Permission denied for create' })
        return
      }

      const writableData = this.filterWritableFields(req.body, role)
      const validation = this.validateData(writableData)
      if (!validation.valid) {
        res.status(400).json({ error: 'Validation failed', details: validation.errors })
        return
      }

      // Auto-assign owner and tracking fields
      const recordData: any = {
        ...writableData,
        _createdBy: userId,
        _updatedBy: userId
      }

      const rls = this.resourceDef.rowLevelSecurity
      if (rls?.enabled && rls.ownerField) {
        if (!recordData[rls.ownerField]) {
          recordData[rls.ownerField] = userId
        }
      }

      // Special handling for the User model (ProjectUser)
      if (this.resourceName === 'users' || this.resourceName === 'user') {
        if (actualRole !== 'admin') {
          res.status(403).json({
            error: 'Restricted Resource',
            message: 'Direct user provisioning via the generic Resources API is disabled. Use the specialized Project Authentication signup endpoint (/auth/signup).'
          })
          return
        }
        if (recordData.password) {
          recordData.password_hash = await hashPlatformUserPassword(recordData.password)
          delete recordData.password
        }
      }

      const record = new this.model(recordData)
      await record.save()

      await this.auditLogModel.create({
        actor: req.user?.userId || 'unknown',
        impersonatedAs: userId !== req.user?.userId ? userId : undefined,
        action: 'create',
        resource: this.resourceName,
        resourceId: record._id,
        changes: writableData,
        ip: req.ip,
        timestamp: new Date()
      })

      dispatchWebhook(this.webhookModel, 'create', this.resourceName, record, this.deliveryLogModel)

      const responseData = this.filterResponseFields(record, role)
      res.status(201).json({ data: responseData })
    } catch (error: any) {
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern || {})[0] || 'unknown'
        res.status(409).json({ error: `Duplicate value for unique field "${field}"` })
        return
      }
      console.error(`[DynamicController] Error creating ${this.resourceName}:`, error)
      res.status(500).json({ error: `Failed to create ${this.resourceName}` })
    }
  }

  /**
   * List records
   */
  listRecords = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role } = this.getEffectiveContext(req)

      if (!this.checkPermission(role, 'canRead')) {
        res.status(403).json({ error: 'Permission denied for read' })
        return
      }

      const { limit, offset } = this.parsePagination(req.query)
      let filters = this.parseFilters(req.query)
      const sort = this.parseSort(req.query)
      const projection = this.parseProjection(req.query)
      const populate = this.getPopulateFields(req.query)

      filters = this.applyRLS(filters, userId, role)

      if (this.resourceDef.softDelete && !(req.query as any).include_deleted) {
        filters['_deleted'] = { $ne: true }
      }

      const query = this.model.find(filters, projection)
        .sort(Object.keys(sort).length > 0 ? sort : { createdAt: -1 })
        .skip(offset)
        .limit(limit)

      populate.forEach(f => query.populate(f))

      const [records, total] = await Promise.all([
        query.exec(),
        this.model.countDocuments(filters)
      ])

      const responseData = records.map(r => this.filterResponseFields(r, role))
      res.json({
        data: responseData,
        pagination: { total, limit, offset, hasMore: offset + limit < total }
      })
    } catch (error) {
      console.error(`[DynamicController] Error listing ${this.resourceName}:`, error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Get single record
   */
  getRecord = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role } = this.getEffectiveContext(req)

      if (!this.checkPermission(role, 'canRead')) {
        res.status(403).json({ error: 'Permission denied' })
        return
      }

      const id = req.params.id as string
      let recordQuery: any

      if (mongoose.Types.ObjectId.isValid(id)) {
        recordQuery = this.model.findById(id)
      } else if (this.resourceDef.lookupField) {
        recordQuery = this.model.findOne({ [this.resourceDef.lookupField]: id })
      } else {
        res.status(400).json({ error: 'Invalid ID format' })
        return
      }

      const projection = this.parseProjection(req.query)
      const populate = this.getPopulateFields(req.query)

      if (projection) recordQuery.select(projection)
      populate.forEach(f => recordQuery.populate(f))

      const record = await recordQuery.exec()

      if (!record || (this.resourceDef.softDelete && record._deleted && !(req.query as any).include_deleted)) {
        res.status(404).json({ error: 'Record not found' })
        return
      }

      if (!this.isOwner(record, userId, role)) {
        res.status(403).json({ error: 'Permission denied (RLS)' })
        return
      }

      const responseData = this.filterResponseFields(record, role)
      res.json({ data: responseData })
    } catch (error) {
      console.error(`[DynamicController] Error fetching ${this.resourceName}:`, error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Update record
   */
  updateRecord = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role } = this.getEffectiveContext(req)

      if (!this.checkPermission(role, 'canUpdate')) {
        res.status(403).json({ error: 'Permission denied' })
        return
      }

      const id = req.params.id as string
      const record = await this.model.findById(id)
      if (!record || (this.resourceDef.softDelete && record._deleted)) {
        res.status(404).json({ error: 'Record not found' })
        return
      }

      if (!this.isOwner(record, userId, role)) {
        res.status(403).json({ error: 'Permission denied (RLS)' })
        return
      }

      const writableData = this.filterWritableFields(req.body, role)
      const validation = this.validateData(writableData, true)
      if (!validation.valid) {
        res.status(400).json({ error: 'Validation failed', details: validation.errors })
        return
      }

      if (this.resourceName === 'users' || this.resourceName === 'user') {
        if (writableData.password) {
          writableData.password_hash = await hashPlatformUserPassword(writableData.password)
          delete writableData.password
        }
      }

      writableData._updatedBy = userId
      Object.assign(record, writableData)
      await record.save()

      await this.auditLogModel.create({
        actor: req.user?.userId || 'unknown',
        impersonatedAs: userId !== req.user?.userId ? userId : undefined,
        action: 'update',
        resource: this.resourceName,
        resourceId: record._id,
        changes: writableData,
        ip: req.ip,
        timestamp: new Date()
      })

      dispatchWebhook(this.webhookModel, 'update', this.resourceName, record, this.deliveryLogModel)

      const responseData = this.filterResponseFields(record, role)
      res.json({ data: responseData })
    } catch (error) {
      console.error(`[DynamicController] Error updating ${this.resourceName}:`, error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Delete record
   */
  deleteRecord = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role } = this.getEffectiveContext(req)

      if (!this.checkPermission(role, 'canDelete')) {
        res.status(403).json({ error: 'Permission denied' })
        return
      }

      const id = req.params.id as string
      const record = await this.model.findById(id)
      if (!record || (this.resourceDef.softDelete && record._deleted)) {
        res.status(404).json({ error: 'Record not found' })
        return
      }

      if (!this.isOwner(record, userId, role)) {
        res.status(403).json({ error: 'Permission denied (RLS)' })
        return
      }

      if (this.resourceDef.softDelete) {
        record._deleted = true
        record._deletedAt = new Date()
        record._deletedBy = userId
        await record.save()
      } else {
        await this.model.findByIdAndDelete(id)
      }

      await this.auditLogModel.create({
        actor: req.user?.userId || 'unknown',
        impersonatedAs: userId !== req.user?.userId ? userId : undefined,
        action: 'delete',
        resource: this.resourceName,
        resourceId: id,
        changes: { deleted: true, softDelete: !!this.resourceDef.softDelete },
        ip: req.ip,
        timestamp: new Date()
      })

      dispatchWebhook(this.webhookModel, 'delete', this.resourceName, record, this.deliveryLogModel)
      res.status(204).send()
    } catch (error) {
      console.error(`[DynamicController] Error deleting ${this.resourceName}:`, error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Restore soft-deleted record
   */
  restoreRecord = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, role } = this.getEffectiveContext(req)

      if (!this.resourceDef.softDelete) {
        res.status(400).json({ error: 'Soft delete not enabled' })
        return
      }

      if (!this.checkPermission(role, 'canUpdate')) {
        res.status(403).json({ error: 'Permission denied' })
        return
      }

      const id = req.params.id as string
      const record = await this.model.findById(id)

      if (!record || !record._deleted) {
        res.status(404).json({ error: 'Deleted record not found' })
        return
      }

      if (!this.isOwner(record, userId, role)) {
        res.status(403).json({ error: 'Permission denied (RLS)' })
        return
      }

      record._deleted = false
      record._deletedAt = null
      record._deletedBy = null
      record._updatedBy = userId
      await record.save()

      res.json({ data: this.filterResponseFields(record, role) })
    } catch (error) {
      res.status(500).json({ error: 'Failed to restore record' })
    }
  }

  // ─── Utility Methods ────────────────────────────────────────────────────────

  private checkPermission(role: string, action: 'canCreate' | 'canRead' | 'canUpdate' | 'canDelete'): boolean {
    if (role === 'admin') return true
    const allowed = (this.resourceDef.permissions as any)?.[action] || []
    return allowed.length === 0 || allowed.includes(role)
  }

  private isOwner(record: any, userId: string | undefined, role: string): boolean {
    if (role === 'admin') return true
    const rls = this.resourceDef.rowLevelSecurity
    if (rls?.enabled && rls.ownerOnly && rls.ownerField && userId) {
      return String(record[rls.ownerField]) === userId
    }
    return true
  }

  private filterWritableFields(data: any, role: string): any {
    if (role === 'admin') return { ...data }
    const filtered: any = {}
    this.resourceDef.fields.forEach(f => {
      if (f.name in data) {
        if (!f.writeRoles || f.writeRoles.length === 0 || f.writeRoles.includes(role)) {
          filtered[f.name] = data[f.name]
        }
      }
    })
    return filtered
  }

  private filterResponseFields(record: any, role: string): any {
    const obj = record.toObject ? record.toObject() : { ...record }
    this.resourceDef.fields.forEach(f => {
      if ((f.readRoles && f.readRoles.length > 0 && !f.readRoles.includes(role) && role !== 'admin') || (f.hidden && role !== 'admin')) {
        delete obj[f.name]
      }
    })
    return obj
  }

  private applyRLS(filters: any, userId: string | undefined, role: string): any {
    const rls = this.resourceDef.rowLevelSecurity
    if (rls?.enabled && rls.ownerOnly && rls.ownerField && userId && role !== 'admin') {
      filters[rls.ownerField] = userId
    }
    return filters
  }

  private parsePagination(query: any) {
    const limit = Math.min(Math.max(parseInt(query.limit) || 20, 1), 100)
    const offset = Math.max(parseInt(query.offset) || 0, 0)
    return { limit, offset }
  }

  private parseFilters(query: any): any {
    const filters: any = {}
    if (query.filter && typeof query.filter === 'object') {
      Object.entries(query.filter).forEach(([k, v]: [string, any]) => {
        if (typeof v === 'object' && v !== null) {
          const ops: any = {}
          Object.entries(v).forEach(([op, val]: [string, any]) => {
            if (['$gt', '$gte', '$lt', '$lte', '$ne', '$in', '$nin', '$regex'].includes(op)) {
              ops[op] = (op === '$in' || op === '$nin') ? (typeof val === 'string' ? val.split(',') : val) : val
              if (op === '$regex') ops['$options'] = 'i'
            }
          })
          if (Object.keys(ops).length > 0) filters[k] = ops
        } else {
          filters[k] = v
        }
      })
    }
    if (query.search && typeof query.search === 'string') {
      const s = query.search.trim()
      const fields = this.resourceDef.fields.filter(f => ['string', 'text', 'email'].includes(f.type))
      if (fields.length > 0) filters['$or'] = fields.map(f => ({ [f.name]: { $regex: s, $options: 'i' } }))
    }
    return filters
  }

  private parseSort(query: any): any {
    const sort: any = {}
    if (query.sort && typeof query.sort === 'string') {
      query.sort.split(',').forEach((s: string) => {
        const field = s.trim()
        if (field.startsWith('-')) sort[field.substring(1)] = -1
        else sort[field] = 1
      })
    }
    return sort
  }

  private parseProjection(query: any): any {
    if (!query.fields || typeof query.fields !== 'string') return null
    const proj: any = { _id: 1, createdAt: 1, updatedAt: 1 }
    query.fields.split(',').forEach((f: string) => {
      const field = f.trim()
      if (field) proj[field] = 1
    })
    return proj
  }

  private getPopulateFields(query: any): string[] {
    if (!query.populate) return []
    const refs = this.resourceDef.fields.filter(f => f.type === 'reference').map(f => f.name)
    if (query.populate === 'all') return refs
    return query.populate.split(',').map((s: string) => s.trim()).filter((f: string) => refs.includes(f))
  }

  private validateData(data: any, isPartial = false): { valid: boolean; errors: string[] } {
    const errors: string[] = []
    this.resourceDef.fields.forEach(f => {
      if (f.required && !isPartial && !(f.name in data)) errors.push(`Field "${f.name}" is required`)
      if (f.name in data) {
        const v = data[f.name]
        if (f.type === 'email' && typeof v === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors.push(`Field "${f.name}" must be valid email`)
        if (f.type === 'number' && typeof v !== 'number' && v !== null) errors.push(`Field "${f.name}" must be a number`)
        if (f.type === 'boolean' && typeof v !== 'boolean' && v !== null) errors.push(`Field "${f.name}" must be a boolean`)
      }
    })
    return { valid: errors.length === 0, errors }
  }
}

export const createGenericCrudController = (
  resourceName: string,
  model: mongoose.Model<any>,
  resourceDef: IResourceDefinition,
  auditLogModel: mongoose.Model<any>,
  webhookModel: mongoose.Model<any>,
  deliveryLogModel: mongoose.Model<any>
) => new DynamicResourceController(resourceName, model, resourceDef, auditLogModel, webhookModel, deliveryLogModel)
