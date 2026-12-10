import { useEffect, useState, useCallback } from 'react'
import { realtimeLogger, LogEntry, LogLevel } from '@/lib/realtimeLogger'

export function useRealtimeLogger() {
  const [logs, setLogs] = useState<LogEntry[]>([])

  useEffect(() => {
    setLogs(realtimeLogger.getLogs())

    const unsubscribe = realtimeLogger.subscribe((newLog) => {
      setLogs(prev => [...prev, newLog])
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const clearLogs = useCallback(() => {
    realtimeLogger.clear()
    setLogs([])
  }, [])

  const filterByLevel = useCallback((level: LogLevel) => {
    return logs.filter(log => log.level === level)
  }, [logs])

  const filterBySource = useCallback((source: LogEntry['source']) => {
    return logs.filter(log => log.source === source)
  }, [logs])

  return {
    logs,
    clearLogs,
    filterByLevel,
    filterBySource,
  }
}
