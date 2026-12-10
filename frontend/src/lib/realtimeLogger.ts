import type { ReactNode } from 'react'

export type LogLevel = 'info' | 'success' | 'warning' | 'error' | 'debug' | 'event'

export interface LogEntry {
  id: string
  timestamp: Date
  level: LogLevel
  message: string
  data?: any
  source: 'connection' | 'message' | 'subscription' | 'limit' | 'error' | 'event'
}

export class RealtimeLogger {
  private logs: LogEntry[] = []
  private maxLogs = 500
  private listeners: Set<(log: LogEntry) => void> = new Set()

  log(level: LogLevel, message: string, source: LogEntry['source'], data?: any) {
    const entry: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      level,
      message,
      data,
      source,
    }

    this.logs.push(entry)

    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Notify listeners
    this.listeners.forEach(listener => listener(entry))
  }

  info(message: string, source: LogEntry['source'], data?: any) {
    this.log('info', message, source, data)
  }

  success(message: string, source: LogEntry['source'], data?: any) {
    this.log('success', message, source, data)
  }

  warning(message: string, source: LogEntry['source'], data?: any) {
    this.log('warning', message, source, data)
  }

  error(message: string, source: LogEntry['source'], data?: any) {
    this.log('error', message, source, data)
  }

  debug(message: string, source: LogEntry['source'], data?: any) {
    this.log('debug', message, source, data)
  }

  event(message: string, data?: any) {
    this.log('event', message, 'event', data)
  }

  getLogs(source?: LogEntry['source']): LogEntry[] {
    if (source) {
      return this.logs.filter(log => log.source === source)
    }
    return [...this.logs]
  }

  clear() {
    this.logs = []
  }

  subscribe(listener: (log: LogEntry) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

export const realtimeLogger = new RealtimeLogger()
