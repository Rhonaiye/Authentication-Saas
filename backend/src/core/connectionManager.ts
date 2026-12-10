import mongoose from 'mongoose'
import { decryptURI } from '@/utils/encryption'
import { IProject } from '@/platform/models/project'

interface ConnectionObject {
  connection: mongoose.Connection
  lastAccessTime: number
}

export class ProjectConnectionManager {
  private connections: Map<string, ConnectionObject> = new Map()
  private maxPoolSize: number = 50
  private idleTimeout: number = 30 * 60 * 1000 // 30 minutes
  private cleanupInterval: NodeJS.Timeout

  constructor() {
    // Start periodic cleanup of idle connections
    this.cleanupInterval = setInterval(() => {
      this.evictIdleConnections()
    }, 5 * 60 * 1000) // Check every 5 minutes
  }

  async getConnection(
    projectId: string,
    project: IProject
  ): Promise<mongoose.Connection> {
    const cached = this.connections.get(projectId)
    if (cached) {
      cached.lastAccessTime = Date.now()
      return cached.connection
    }

    // Create new connection
    let connection: mongoose.Connection

    if (project.database_mode === 'managed') {
      connection = await this.createManagedConnection(projectId, project)
    } else {
      connection = await this.createExternalConnection(projectId, project)
    }

    this.connections.set(projectId, {
      connection,
      lastAccessTime: Date.now()
    })

    // Check if pool is full and evict if needed
    if (this.connections.size > this.maxPoolSize) {
      this.evictIdleConnections()
    }

    return connection
  }

  async closeConnection(projectId: string): Promise<void> {
    const connectionObj = this.connections.get(projectId)
    if (connectionObj) {
      try {
        await connectionObj.connection.close()
      } catch (error) {
        console.error(`Error closing connection for project ${projectId}:`, error)
      }
      this.connections.delete(projectId)
    }
  }

  async closeAllConnections(): Promise<void> {
    const closePromises = Array.from(this.connections.keys()).map((projectId) =>
      this.closeConnection(projectId)
    )
    await Promise.all(closePromises)
    clearInterval(this.cleanupInterval)
  }

  private evictIdleConnections(): void {
    const now = Date.now()
    const toEvict: string[] = []

    this.connections.forEach((connectionObj, projectId) => {
      if (now - connectionObj.lastAccessTime > this.idleTimeout) {
        toEvict.push(projectId)
      }
    })

    // Evict oldest if we're over the pool size limit
    if (this.connections.size > this.maxPoolSize) {
      const sortedByAccess = Array.from(this.connections.entries())
        .sort((a, b) => a[1].lastAccessTime - b[1].lastAccessTime)
        .slice(0, Math.ceil(this.connections.size - this.maxPoolSize) + 1)

      sortedByAccess.forEach(([projectId]) => {
        if (!toEvict.includes(projectId)) {
          toEvict.push(projectId)
        }
      })
    }

    toEvict.forEach((projectId) => {
      this.closeConnection(projectId)
    })

    if (toEvict.length > 0) {
      console.log(`Evicted ${toEvict.length} idle project connections`)
    }
  }

  private async createManagedConnection(
    projectId: string,
    project: IProject
  ): Promise<mongoose.Connection> {
    const managedUri = process.env.MANAGED_DB_URI || 'mongodb://localhost:27017'
    const dbName = project.database_name || `cloudspak_project_${projectId}`
    const uri = `${managedUri}/${dbName}`

    try {
      const connection = await mongoose.createConnection(uri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000
      }).asPromise()

      console.log(`✓ Connected to managed project DB: ${dbName}`)
      return connection
    } catch (error) {
      console.error(
        `✗ Failed to connect to managed project DB ${dbName}:`,
        error
      )
      throw error
    }
  }

  private async createExternalConnection(
    projectId: string,
    project: IProject
  ): Promise<mongoose.Connection> {
    if (!project.encrypted_external_uri) {
      throw new Error(`No external URI provided for project ${projectId}`)
    }

    try {
      const decryptedUri = decryptURI(project.encrypted_external_uri)

      const connection = await mongoose.createConnection(decryptedUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000
      }).asPromise()

      console.log(`✓ Connected to external project DB for project: ${projectId}`)
      return connection
    } catch (error) {
      console.error(
        `✗ Failed to connect to external project DB for ${projectId}:`,
        error
      )
      throw error
    }
  }
}

// Global singleton instance
let connectionManager: ProjectConnectionManager | null = null

export const getConnectionManager = (): ProjectConnectionManager => {
  if (!connectionManager) {
    connectionManager = new ProjectConnectionManager()
  }
  return connectionManager
}

export const closeAllProjectConnections = async (): Promise<void> => {
  if (connectionManager) {
    await connectionManager.closeAllConnections()
  }
}
