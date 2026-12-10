/**
 * Usage Tracker
 * 
 * Lightweight recorder that forwards to QuotaService.
 * Maintains backward-compatible API for existing callers.
 */

import { getQuotaService } from './quota/QuotaService'

interface UsageRecord {
  projectId: string
  type: 'message_sent' | 'connection' | 'typing' | 'presence_update'
  timestamp: Date
}

// Keep a small in-memory log for recent activity (last 24h)
const usageRecords: UsageRecord[] = []

export function recordUsage(projectId: string, usageType: UsageRecord['type']): void {
  usageRecords.push({ projectId, type: usageType, timestamp: new Date() })

  // Track via QuotaService
  if (usageType === 'message_sent') {
    getQuotaService().recordMessage(projectId)
  }

  // Keep only recent records (last 24 hours)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
  while (usageRecords.length > 0 && usageRecords[0].timestamp < oneDayAgo) {
    usageRecords.shift()
  }
}

export function recordConnectionStart(projectId: string): void {
  getQuotaService().recordConnectionStart(projectId)
  recordUsage(projectId, 'connection')
}

export function recordConnectionEnd(projectId: string): void {
  getQuotaService().recordConnectionEnd(projectId)
}

export function getConcurrentConnections(projectId: string): number {
  return getQuotaService().getConcurrentConnections(projectId)
}

export function getMonthlyMessageCount(projectId: string): number {
  return getQuotaService().getMonthlyMessageCount(projectId)
}

export function getUsageStats(projectId: string) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const recentUsage = usageRecords.filter(
    record => record.projectId === projectId && record.timestamp > oneHourAgo
  )

  return {
    concurrentConnections: getConcurrentConnections(projectId),
    monthlyMessages: getMonthlyMessageCount(projectId),
    recentUsage,
  }
}

export function resetMonthlyCount(projectId: string): void {
  getQuotaService().resetMonthlyCount(projectId)
}
