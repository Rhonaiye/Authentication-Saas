import { Response } from 'express'
import { faker } from '@faker-js/faker'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { logProjectAction } from '@/utils/auditService'

/**
 * Endpoint to seed a resource with fake data.
 * POST /api/projects/:projectId/resources/:resourceName/seed
 */
export const seedResource = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId, resourceName } = req.params
        const count = parseInt(req.query.count as string) || 10

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const resourceDef = await resourceDefModel.findOne({ name: resourceName })
        if (!resourceDef) {
            res.status(404).json({ error: `Resource "${resourceName}" not found` })
            return
        }

        const resourceModel = modelFactory.getOrCreateDynamicModel(connection, resourceDef)

        const fakeRecords = []
        for (let i = 0; i < count; i++) {
            const data: any = {}
            resourceDef.fields.forEach((field: any) => {
                if (field.name.startsWith('_')) return

                switch (field.type) {
                    case 'string':
                        data[field.name] = faker.word.sample()
                        break
                    case 'text':
                        data[field.name] = faker.lorem.paragraph()
                        break
                    case 'number':
                        data[field.name] = faker.number.int({ min: 1, max: 1000 })
                        break
                    case 'boolean':
                        data[field.name] = faker.datatype.boolean()
                        break
                    case 'email':
                        data[field.name] = faker.internet.email()
                        break
                    case 'date':
                        data[field.name] = faker.date.recent()
                        break
                    case 'enum':
                        if (field.enum && field.enum.length > 0) {
                            data[field.name] = faker.helpers.arrayElement(field.enum)
                        }
                        break
                }
            })
            fakeRecords.push(data)
        }

        const inserted = await resourceModel.insertMany(fakeRecords)

        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'seed_data',
            resource: resourceName as string,
            details: { count: inserted.length },
            ip: req.ip
        })

        res.status(201).json({
            message: `Successfully seeded ${inserted.length} records for ${resourceName}`,
            data: inserted
        })
    } catch (error) {
        console.error('Seeding error:', error)
        res.status(500).json({ error: 'Failed to seed resource data' })
    }
}
