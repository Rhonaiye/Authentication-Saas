import { IResourceDefinition } from '@/crud-generator/schema-builder'

/**
 * Dynamically generates an OpenAPI 3.0 specification for a project's dynamic resources.
 */
export const generateOpenApiSpec = (
    projectId: string,
    projectName: string,
    resourceDefs: IResourceDefinition[]
) => {
    const spec: any = {
        openapi: '3.0.0',
        info: {
            title: `${projectName} API`,
            description: `Dynamic CRUD API for project ${projectName}`,
            version: '1.0.0'
        },
        servers: [
            {
                url: `${process.env.BASE_URL || 'http://localhost:3000'}/api/projects/${projectId}`,
                description: 'Project API Server'
            }
        ],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                },
                ApiKeyAuth: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'x-api-key'
                }
            },
            schemas: {
                LoginRequest: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: { type: 'string', format: 'email' },
                        password: { type: 'string', format: 'password' }
                    }
                },
                SignupRequest: {
                    type: 'object',
                    required: ['name', 'email', 'password'],
                    properties: {
                        name: { type: 'string' },
                        email: { type: 'string', format: 'email' },
                        password: { type: 'string', format: 'password' },
                        phone: { type: 'string' }
                    }
                },
                ForgotPasswordRequest: {
                    type: 'object',
                    required: ['email'],
                    properties: {
                        email: { type: 'string', format: 'email' }
                    }
                },
                ResetPasswordRequest: {
                    type: 'object',
                    required: ['token', 'newPassword'],
                    properties: {
                        token: { type: 'string' },
                        newPassword: { type: 'string', format: 'password' }
                    }
                },
                AuthResponse: {
                    type: 'object',
                    properties: {
                        token: { type: 'string' },
                        user: {
                            type: 'object',
                            properties: {
                                id: { type: 'string' },
                                name: { type: 'string' },
                                email: { type: 'string' },
                                role: { type: 'string' }
                            }
                        }
                    }
                }
            }
        },
        paths: {
            '/auth/signup': {
                post: {
                    summary: 'User Signup',
                    tags: ['Authentication'],
                    security: [{ ApiKeyAuth: [] }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/SignupRequest' } } }
                    },
                    responses: {
                        201: { description: 'Created', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
                    }
                }
            },
            '/auth/login': {
                post: {
                    summary: 'User Login',
                    tags: ['Authentication'],
                    security: [{ ApiKeyAuth: [] }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } }
                    },
                    responses: {
                        200: { description: 'Success', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } }
                    }
                }
            },
            '/auth/forgot-password': {
                post: {
                    summary: 'Request Password Reset',
                    tags: ['Authentication'],
                    security: [{ ApiKeyAuth: [] }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/ForgotPasswordRequest' } } }
                    },
                    responses: {
                        200: { description: 'Email sent' }
                    }
                }
            },
            '/auth/reset-password': {
                post: {
                    summary: 'Reset Password',
                    tags: ['Authentication'],
                    security: [{ ApiKeyAuth: [] }],
                    requestBody: {
                        required: true,
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/ResetPasswordRequest' } } }
                    },
                    responses: {
                        200: { description: 'Password reset successful' }
                    }
                }
            }
        }
    }

    resourceDefs.forEach((def) => {
        const resourceName = def.name
        const schemaName = resourceName.charAt(0).toUpperCase() + resourceName.slice(1)

        // Add Schema definition
        spec.components.schemas[schemaName] = {
            type: 'object',
            properties: {}
        }

        def.fields.forEach((field) => {
            let type = 'string'
            let format: string | undefined

            switch (field.type) {
                case 'number': type = 'number'; break
                case 'boolean': type = 'boolean'; break
                case 'date': type = 'string'; format = 'date-time'; break
            }

            spec.components.schemas[schemaName].properties[field.name] = {
                type,
                format,
                description: field.name
            }
        })

        // Add Paths
        spec.paths[`/resources/${resourceName}`] = {
            get: {
                summary: `List ${resourceName}`,
                tags: [schemaName],
                security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
                responses: {
                    200: {
                        description: 'Success',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: { type: 'array', items: { $ref: `#/components/schemas/${schemaName}` } },
                                        pagination: {
                                            type: 'object',
                                            properties: {
                                                total: { type: 'integer' },
                                                limit: { type: 'integer' },
                                                offset: { type: 'integer' },
                                                hasMore: { type: 'boolean' }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            post: {
                summary: `Create ${resourceName}`,
                tags: [schemaName],
                security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: { $ref: `#/components/schemas/${schemaName}` }
                        }
                    }
                },
                responses: {
                    201: {
                        description: 'Created',
                        content: {
                            'application/json': {
                                schema: { $ref: `#/components/schemas/${schemaName}` }
                            }
                        }
                    }
                }
            }
        }

        const idParamDescription = def.lookupField
            ? `The MongoDB ID or the natural key (${def.lookupField}) of the resource.`
            : 'The MongoDB ID of the resource.'

        spec.paths[`/resources/${resourceName}/{id}`] = {
            get: {
                summary: def.lookupField ? `Get ${resourceName} by ID or ${def.lookupField}` : `Get ${resourceName} by ID`,
                description: idParamDescription,
                tags: [schemaName],
                security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
                parameters: [{
                    name: 'id',
                    in: 'path',
                    required: true,
                    description: idParamDescription,
                    schema: { type: 'string' }
                }],
                responses: {
                    200: {
                        description: 'Success',
                        content: { 'application/json': { schema: { $ref: `#/components/schemas/${schemaName}` } } }
                    }
                }
            },
            put: {
                summary: def.lookupField ? `Update ${resourceName} by ID or ${def.lookupField}` : `Update ${resourceName}`,
                description: idParamDescription,
                tags: [schemaName],
                security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
                parameters: [{
                    name: 'id',
                    in: 'path',
                    required: true,
                    description: idParamDescription,
                    schema: { type: 'string' }
                }],
                requestBody: {
                    content: { 'application/json': { schema: { $ref: `#/components/schemas/${schemaName}` } } }
                },
                responses: {
                    200: { description: 'Updated' }
                }
            },
            delete: {
                summary: def.lookupField ? `Delete ${resourceName} by ID or ${def.lookupField}` : `Delete ${resourceName}`,
                description: idParamDescription,
                tags: [schemaName],
                security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
                parameters: [{
                    name: 'id',
                    in: 'path',
                    required: true,
                    description: idParamDescription,
                    schema: { type: 'string' }
                }],
                responses: {
                    200: { description: 'Deleted' }
                }
            }
        }
    })

    return spec
}
