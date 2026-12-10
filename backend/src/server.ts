import { createServer } from 'http'
import dotenv from 'dotenv'

dotenv.config()


import mongoose from 'mongoose'
import app from './app'
import connectPlatformDB from './config/platformDb'
import { closeAllProjectConnections } from './core/connectionManager'
import { CronScheduler } from './edge-functions/runtime/cronScheduler'
import EdgeFunction from './edge-functions/models/function'
import { initializeSocketIO } from './realtime/socketManager'
import { setupRealtimeEngine } from './realtime/index'
import { getPresenceService } from './realtime/presence/PresenceService'



// Environment variable validation
const requiredEnvVars = [
  'JWT_SECRET',
  'MONGODB_URI',
  'MONGODB_DB_NAME',
  'PLATFORM_MONGODB_URI',
  'PLATFORM_MONGODB_DB_NAME'
]

const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar])
if (missingEnvVars.length > 0) {
  console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`)
  process.exit(1)
}

const PORT = process.env.PORT || 3000
const HOST: string = process.env.HOST || '0.0.0.0'

const server = createServer(app)

// Initialize Socket.io realtime engine
const io = initializeSocketIO(server)
setupRealtimeEngine(io).then(() => {
  console.log('🚀 Realtime Engine initialized (Broker + Quota + Presence)')
}).catch(err => {
  console.error('❌ Failed to initialize Realtime Engine:', err)
})

// Start server
const startServer = async () => {
  try {
    await connectPlatformDB()

    // Start cron scheduler
    const cronScheduler = CronScheduler.getInstance()
    await cronScheduler.start({ edgeFunctionModel: EdgeFunction })

    server.listen(PORT, HOST as any, () => {
      console.log(`✅ Server is running on port ${PORT}`)
      console.log(`📡 WebSocket (realtime engine) ready at ws://localhost:${PORT}`)
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...')

  // Shutdown cron scheduler
  const cronScheduler = CronScheduler.getInstance()
  cronScheduler.gracefulShutdown()

  server.close(async () => {
    getPresenceService().shutdown()
    await closeAllProjectConnections()
    await mongoose.connection.close()
    process.exit(0)
  })
})

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...')

  // Shutdown cron scheduler
  const cronScheduler = CronScheduler.getInstance()
  cronScheduler.gracefulShutdown()

  server.close(async () => {
    getPresenceService().shutdown()
    await closeAllProjectConnections()
    await mongoose.connection.close()
    process.exit(0)
  })
})