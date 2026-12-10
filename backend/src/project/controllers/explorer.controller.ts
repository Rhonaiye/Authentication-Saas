import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { generateOpenApiSpec } from '@/core/swaggerGenerator'

/**
 * Endpoint to get the OpenAPI specification for a project.
 * GET /api/projects/:projectId/docs/openapi.json
 */
export const getProjectOpenApiSpec = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)

        const resourceDefs = await resourceDefModel.find({ is_active: true })

        const spec = generateOpenApiSpec(projectId as string, project.name, resourceDefs)

        res.json(spec)
    } catch (error) {
        console.error('Error generating OpenAPI spec:', error)
        res.status(500).json({ error: 'Failed to generate API documentation' })
    }
}

/**
 * Serves the Swagger UI HTML page for a project.
 * GET /api/projects/:projectId/docs
 */
export const getProjectSwaggerUI = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const apiKey = req.query.apiKey as string

        const project = await Project.findById(projectId)
        const projectName = project ? project.name : 'Project'

        const specUrl = `/api/projects/${projectId}/docs/openapi.json${apiKey ? `?apiKey=${apiKey}` : ''}`

        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>${projectName} API Documentation</title>
    <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
    <style>
        html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }
        *, *:before, *:after { box-sizing: inherit; }
        body { margin: 0; background: #fafafa; }
    </style>
</head>
<body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"></script>
    <script>
    window.onload = function() {
        const ui = SwaggerUIBundle({
            url: "${specUrl}",
            dom_id: '#swagger-ui',
            deepLinking: true,
            presets: [
                SwaggerUIBundle.presets.apis,
                SwaggerUIStandalonePreset
            ],
            plugins: [
                SwaggerUIBundle.plugins.DownloadUrl
            ],
            layout: "StandaloneLayout",
            onComplete: function() {
                // Automatically authorize if apiKey is present in the URL
                const urlParams = new URLSearchParams(window.location.search);
                const apiKey = urlParams.get('apiKey');
                if (apiKey) {
                    ui.preauthorizeApiKey('ApiKeyAuth', apiKey);
                    console.log('Swagger UI: Automatically authorized with project API Key');
                }
            }
        });
        window.ui = ui;
    };
    </script>
</body>
</html>
        `
        res.status(200).send(html)
    } catch (error) {
        console.error('Error serving Swagger UI:', error)
        res.status(500).send('Failed to load documentation UI')
    }
}
