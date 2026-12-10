import { Socket } from 'socket.io'
import jwt from 'jsonwebtoken'

interface SocketData {
  userId?: string
  email?: string
  projectId?: string
  role?: string
  tokenType?: 'platform' | 'project'
}

export function validateSocketConnection(socket: Socket): boolean {
  try {
    const token = socket.handshake.auth.token as string
    const projectId = socket.handshake.auth.projectId as string

    if (!token || !projectId) {
      console.error('Missing auth credentials on connection')
      return false
    }

    // Verify token once at connection time
    let decoded: any
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET!)
    } catch (err) {
      console.error('Invalid token signature:', err)
      return false
    }

    // Store decoded data in socket for later use
    socket.data.userId = decoded.userId
    socket.data.email = decoded.email
    socket.data.role = decoded.role
    socket.data.projectId = projectId
    socket.data.tokenType = decoded.scope === 'project' ? 'project' : 'platform'

    // Join user-specific room for direct messages
    socket.join(`user:${decoded.userId}`)

    // Join project room
    socket.join(`project:${projectId}`)

    return true
  } catch (error) {
    console.error('Socket connection validation error:', error)
    return false
  }
}

export function getSocketUser(socket: Socket): SocketData {
  return {
    userId: socket.data.userId,
    email: socket.data.email,
    projectId: socket.data.projectId,
    role: socket.data.role,
    tokenType: socket.data.tokenType,
  }
}

export function ensureSocketAuthenticated(socket: Socket): boolean {
  return !!(socket.data.userId && socket.data.projectId && socket.data.email)
}

export function isSocketAdmin(socket: Socket): boolean {
  return ensureSocketAuthenticated(socket) && socket.data.role === 'admin'
}
