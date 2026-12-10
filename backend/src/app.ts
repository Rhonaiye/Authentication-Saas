import express, { Express, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import authRouter from './platform/routes/auth.routes';
import userRouter from './platform/routes/user.routes';
import apiKeyRouter from './platform/routes/apiKey.routes';
import projectRouter from './platform/routes/project.routes';
import resourceRouter from './platform/routes/resource.routes';
import billingRouter from './platform/routes/billing.routes';
import projectAuthRouter from './project/routes/projectAuth.routes';
import emailTemplateRouter from './project/routes/emailTemplate.routes';
import fileRouter from './project/routes/file.routes';
import roleRouter from './project/routes/role.routes';
import chatRouter from './project/routes/chat.routes';
import notificationRouter from './project/routes/notification.routes';
import webhookRouter from './project/routes/webhook.routes';
import explorerRouter from './project/routes/explorer.routes';
import functionRouter from './edge-functions/routes/functions.routes';
import secretRouter from './edge-functions/routes/secrets.routes';
import executionRouter from './edge-functions/routes/execution.routes';
import endpointRouter from './edge-functions/routes/endpoints.routes';
import marketplaceRouter from './platform/routes/marketplace.routes';
import { authMiddleware, AuthRequest } from './core/authMiddleware';
import { requireProjectAccess } from './platform/middleware/projectMiddleware';
import { dualAuthMiddleware } from './project/middleware/projectAuthMiddleware';
import { getConnectionManager } from './core/connectionManager';
import { getModelFactory } from './project/models/modelFactory';
import { IProject } from './platform/models/project';
import { createGenericCrudController } from './crud-generator/resource-controller';
import { analyticsMiddleware } from './core/analyticsMiddleware';
import { checkPlanLimit } from './core/planEnforcement';
import { dynamicProjectRateLimiter } from './middleware/projectRateLimiter';
import { hasPermission, DEFAULT_ROLE_PERMISSIONS } from './utils/rbac';

const app: Express = express();

// Trust proxy
app.set('trust proxy', 1);

// Security Middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "https://r2cdn.perplexity.ai"],
        imgSrc: ["'self'", "data:", "https://unpkg.com"],
        connectSrc: ["'self'", "https://unpkg.com"],
      },
    },
  })
);

// CORS Configuration
const allowedOrigins = [
  'http://localhost:3001',
  'http://172.20.10.2:3001', // frontend
  'http://172.20.10.2:3000' // backend
];
const corsOptions = {
  origin: function (origin: any, callback: any) {
    // allow requests with no origin (like mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      return callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Logging Middleware
app.use(morgan('combined'));

// Rate Limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '15000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body Parsing Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API Routes

// ─── Dynamic CRUD Route Handler ─────────────────────────────────────────────
// Handles all CRUD operations for dynamically defined resources:
//   POST   /api/projects/:projectId/resources/:resourceName
//   GET    /api/projects/:projectId/resources/:resourceName
//   GET    /api/projects/:projectId/resources/:resourceName/:id
//   PUT    /api/projects/:projectId/resources/:resourceName/:id
//   DELETE /api/projects/:projectId/resources/:resourceName/:id
//
// This is moved to the top to ensure it matches before more generic routes or
// routers that might use a different authentication middleware.
// ─────────────────────────────────────────────────────────────────────────────

const dynamicCrudHandler = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { projectId, resourceName, id } = req.params

    // Get the project (already attached by requireProjectAccess)
    const project = (req as any).project as IProject
    if (!project) {
      res.status(404).json({ error: 'Project not found' })
      return
    }

    // Get project DB connection
    const connectionManager = getConnectionManager()
    const connection = await connectionManager.getConnection(projectId as string, project)

    // Get ModelFactory
    const modelFactory = getModelFactory()
    modelFactory.registerModels(connection)

    // Look up the resource definition from the project DB
    const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)
    const resourceDef = await resourceDefModel.findOne({
      name: resourceName,
      is_active: true
    })

    if (!resourceDef) {
      res.status(404).json({ error: `Resource "${resourceName}" not found` })
      return
    }

    // Get or create the dynamic Mongoose model
    const model = modelFactory.getOrCreateDynamicModel(connection, resourceDef)

    // Get AuditLog model
    const auditLogModel = modelFactory.getAuditLogModel(connection)

    // Get Webhook model
    const webhookModel = modelFactory.getWebhookModel(connection)

    // Get Webhook Delivery Log model
    const deliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

    // Create CRUD controller for this resource
    const controller = createGenericCrudController(
      resourceDef.name,
      model,
      resourceDef,
      auditLogModel,
      webhookModel,
      deliveryLogModel
    )

    // Check Permissions
    const method = req.method.toUpperCase()
    let requiredPermission = ''

    if (id) {
      switch (method) {
        case 'GET': requiredPermission = `${resourceName}:read`; break
        case 'PUT': requiredPermission = `${resourceName}:update`; break
        case 'DELETE': requiredPermission = `${resourceName}:delete`; break
      }
    } else {
      switch (method) {
        case 'GET': requiredPermission = `${resourceName}:read`; break
        case 'POST': requiredPermission = `${resourceName}:create`; break
      }
    }

    // Call permission check logic
    const user = req.user
    if (user && user.role !== 'admin') {
      // 1. Owner bypass
      if (project.owner.toString() === user.userId) {
        // Access granted
      } else {
        const ProjectRoleModel = modelFactory.getProjectRoleModel(connection)
        const effectiveRole = user.role === 'user' ? 'editor' : user.role
        const roleDoc = await ProjectRoleModel.findOne({ name: effectiveRole })

        let isAllowed = false
        if (roleDoc) {
          isAllowed = hasPermission(roleDoc.permissions, requiredPermission)
        } else {
          const perms = DEFAULT_ROLE_PERMISSIONS[effectiveRole] || []
          isAllowed = hasPermission(perms, requiredPermission)
        }

        if (!isAllowed) {
          res.status(403).json({ error: `Permission denied: ${requiredPermission}` })
          return
        }
      }
    }

    // Route to the correct handler based on HTTP method + presence of :id
    if (id) {
      switch (method) {
        case 'GET':
          await controller.getRecord(req, res)
          return
        case 'PUT':
          await controller.updateRecord(req, res)
          return
        case 'DELETE':
          await controller.deleteRecord(req, res)
          return
        default:
          res.status(405).json({ error: 'Method not allowed' })
          return
      }
    } else {
      switch (method) {
        case 'GET':
          await controller.listRecords(req, res)
          return
        case 'POST':
          await controller.createRecord(req, res)
          return
        default:
          res.status(405).json({ error: 'Method not allowed' })
          return
      }
    }
  } catch (error) {
    console.error('Dynamic CRUD error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

// Mount dynamic CRUD endpoints with dual-auth (project JWT or platform JWT)
app.all(
  [
    '/api/projects/:projectId/resources/:resourceName',
    '/api/projects/:projectId/resources/:resourceName/:id'
  ],
  analyticsMiddleware,
  dualAuthMiddleware,
  dynamicProjectRateLimiter,
  checkPlanLimit('max_api_calls_monthly'),
  dynamicCrudHandler
);

app.use('/api', authRouter);
app.use('/api', userRouter);
app.use('/api', apiKeyRouter);
app.use('/api', projectRouter);
app.use('/api', resourceRouter);
app.use('/api', billingRouter);
app.use('/api', marketplaceRouter);
app.use('/api', projectAuthRouter);
app.use('/api', emailTemplateRouter);
app.use('/api', fileRouter);
app.use('/api', roleRouter);
app.use('/api', chatRouter);
app.use('/api', notificationRouter);
app.use('/api', webhookRouter);
app.use('/api', explorerRouter);
// Edge Functions Routes
app.use('/api', functionRouter);
app.use('/api', secretRouter);
app.use('/api', executionRouter);
// Public function endpoints (auth handled per function)
app.use('/api', analyticsMiddleware, endpointRouter);

// Restore soft-deleted records
app.post(
  '/api/projects/:projectId/resources/:resourceName/:id/restore',
  analyticsMiddleware,
  dualAuthMiddleware,
  async (req: AuthRequest, res: express.Response) => {
    try {
      const { projectId, resourceName, id } = req.params
      const project = (req as any).project as IProject
      if (!project) { res.status(404).json({ error: 'Project not found' }); return }

      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(projectId as string, project)
      const modelFactory = getModelFactory()
      modelFactory.registerModels(connection)

      const resourceDefModel = modelFactory.getResourceDefinitionModel(connection)
      const resourceDef = await resourceDefModel.findOne({ name: resourceName, is_active: true })
      if (!resourceDef) { res.status(404).json({ error: `Resource "${resourceName}" not found` }); return }
      if (!resourceDef.softDelete) { res.status(400).json({ error: 'Soft delete not enabled' }); return }

      const model = modelFactory.getOrCreateDynamicModel(connection, resourceDef)
      const auditLogModel = modelFactory.getAuditLogModel(connection)
      const webhookModel = modelFactory.getWebhookModel(connection)
      const deliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

      const controller = createGenericCrudController(resourceDef.name, model, resourceDef, auditLogModel, webhookModel, deliveryLogModel)
      await controller.restoreRecord(req, res)
    } catch (error) {
      console.error('Restore error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }
);

// Webhook delivery logs endpoint
app.get(
  '/api/projects/:projectId/webhooks/:webhookId/deliveries',
  authMiddleware,
  requireProjectAccess,
  async (req: AuthRequest, res: express.Response) => {
    try {
      const { projectId, webhookId } = req.params
      const project = (req as any).project as IProject
      if (!project) { res.status(404).json({ error: 'Project not found' }); return }

      const connectionManager = getConnectionManager()
      const connection = await connectionManager.getConnection(projectId as string, project)
      const modelFactory = getModelFactory()
      modelFactory.registerModels(connection)

      const deliveryLogModel = modelFactory.getWebhookDeliveryLogModel(connection)

      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100)
      const offset = Math.max(parseInt(req.query.offset as string) || 0, 0)

      const total = await deliveryLogModel.countDocuments({ webhook_id: webhookId })
      const logs = await deliveryLogModel
        .find({ webhook_id: webhookId })
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .exec()

      res.json({ data: logs, pagination: { total, limit, offset, hasMore: offset + limit < total } })
    } catch (error) {
      console.error('Webhook delivery logs error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }
);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', path: req.path });
});

// Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ error: message, status });
});

export default app;
