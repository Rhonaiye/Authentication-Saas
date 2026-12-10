import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'

/**
 * Middleware factory to validate request body/params/query against a Zod schema.
 */
export const validate = (schema: z.ZodSchema) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params
            })
            next()
        } catch (error: any) {
            if (error instanceof z.ZodError) {
                console.log('Validation Error:', JSON.stringify(error.issues, null, 2))
                res.status(400).json({
                    error: 'Validation failed',
                    details: error.issues.map((e: any) => ({
                        path: e.path,
                        message: e.message
                    }))
                })
                return
            }
            next(error)
        }
    }
}
