import { Response } from 'express'
import { AuthRequest } from '@/core/authMiddleware'
import { DATA_LIBRARY } from '@/core/dataLibrary'
import { RESOURCE_TEMPLATES } from '@/core/templates'

/**
 * Controller for accessing the global Marketplace Data Library.
 * This allows querying seed data without necessarily deploying it to a project.
 */
export const marketplaceDataController = {
    /**
     * List available categories in the Marketplace.
     */
    listCategories: async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const categories = Object.keys(DATA_LIBRARY).map(key => {
                const template = (RESOURCE_TEMPLATES as any)[key]
                return {
                    id: key,
                    displayName: template?.displayName || key,
                    description: template?.description || '',
                    recordCount: (DATA_LIBRARY as any)[key].length,
                    lookupField: (template as any)?.lookupField || 'name'
                }
            })
            res.json({ data: categories })
        } catch (error) {
            res.status(500).json({ error: 'Failed to list marketplace categories' })
        }
    },

    /**
     * List records for a specific category.
     * Supports search and pagination.
     */
    listRecords: async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const category = req.params.category as string
            const { search, limit = '20', offset = '0' } = req.query as any

            const data = (DATA_LIBRARY as any)[category]
            if (!data) {
                res.status(404).json({ error: `Category "${category}" not found` })
                return
            }

            let filteredData = [...data]

            // Search logic (across all string fields)
            if (search) {
                const term = search.toLowerCase()
                filteredData = filteredData.filter((item: any) =>
                    Object.values(item).some(val =>
                        String(val).toLowerCase().includes(term)
                    )
                )
            }

            const total = filteredData.length
            const l = Math.min(Math.max(parseInt(limit), 1), 100)
            const o = Math.max(parseInt(offset), 0)

            const paginatedData = filteredData.slice(o, o + l)

            res.json({
                data: paginatedData,
                pagination: {
                    total,
                    limit: l,
                    offset: o,
                    hasMore: o + l < total
                }
            })
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch marketplace records' })
        }
    },

    /**
     * Get a specific record by its primary key (name, iso_code, etc.).
     */
    getRecord: async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const category = req.params.category as string
            const key = req.params.key as string
            const data = (DATA_LIBRARY as any)[category]
            const template = (RESOURCE_TEMPLATES as any)[category]

            if (!data) {
                res.status(404).json({ error: `Category "${category}" not found` })
                return
            }

            const lookupField = template?.lookupField || 'name'
            const record = data.find((item: any) =>
                String((item as any)[lookupField]).toLowerCase() === (key || '').toLowerCase()
            )

            if (!record) {
                res.status(404).json({ error: `Record "${key}" not found in ${category}` })
                return
            }

            res.json({ data: record })
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch marketplace record' })
        }
    }
}
