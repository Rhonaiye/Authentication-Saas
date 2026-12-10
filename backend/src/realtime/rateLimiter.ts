/**
 * Rate Limiter
 * 
 * Thin middleware wrapper that delegates all quota checks to QuotaService.
 * This file exists for backward compatibility with imports.
 */

import { Socket } from 'socket.io'
import { getQuotaService, SubscriptionTier, TierLimits } from './quota/QuotaService'

// Re-export for backward compatibility
export { SubscriptionTier, TierLimits } from './quota/QuotaService'

export async function getProjectTier(projectId: string): Promise<SubscriptionTier> {
  return getQuotaService().getProjectTier(projectId)
}

export function getLimits(tier: SubscriptionTier): TierLimits {
  return getQuotaService().getLimits(tier)
}

export async function checkConnectionLimit(projectId: string, socket: Socket): Promise<boolean> {
  const result = await getQuotaService().canConnect(projectId)
  if (!result.allowed) {
    socket.emit('error:limit_exceeded', {
      type: result.reason,
      limit: result.limit,
      current: result.current,
    })
    return false
  }
  return true
}

export async function checkMessageLimit(projectId: string, socket?: Socket): Promise<boolean> {
  const result = await getQuotaService().canSendMessage(projectId)
  if (!result.allowed && socket) {
    socket.emit('error:limit_exceeded', { type: result.reason })
  }
  return result.allowed
}

export async function checkMessageLength(projectId: string, messageLength: number, socket?: Socket): Promise<boolean> {
  const result = await getQuotaService().canSendMessage(projectId, messageLength)
  if (!result.allowed && socket) {
    socket.emit('error:limit_exceeded', { type: result.reason })
  }
  return result.allowed
}

export async function checkChannelLimit(projectId: string, currentChannelCount: number, socket?: Socket): Promise<boolean> {
  const result = await getQuotaService().canCreateChannel(projectId, currentChannelCount)
  if (!result.allowed && socket) {
    socket.emit('error:limit_exceeded', { type: result.reason })
  }
  return result.allowed
}

export function setProjectTier(projectId: string, tier: SubscriptionTier): void {
  getQuotaService().setProjectTier(projectId, tier)
}

export async function getLimitStatus(projectId: string, tier: SubscriptionTier) {
  return getQuotaService().getLimitStatus(projectId)
}

export async function enforceRealtimeLimits(socket: Socket): Promise<boolean> {
  const projectId = socket.data.projectId as string
  if (!projectId) return false
  return checkConnectionLimit(projectId, socket)
}
