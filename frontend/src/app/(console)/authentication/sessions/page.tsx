'use client'

import { useProject } from '@/context/ProjectContext'
import { useState, useEffect } from 'react'
import { apiSvc } from '@/lib/api'

export default function SessionsPage() {
  const { activeProject } = useProject()
  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeProject) {
      fetchSessions()
    }
  }, [activeProject])

  const fetchSessions = async () => {
    if (!activeProject) return
    try {
      setLoading(true)
      const res = await apiSvc.listAuthSessions(activeProject.id)
      setSessions(res.data.sessions || [])
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!activeProject) {
    return <div className="text-center text-gray-400">Select a project to view sessions</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Active Sessions</h1>
        <p className="text-sm text-gray-400">
          Monitor and revoke user sessions and devices
        </p>
      </div>

      <div className="v-card p-6">
        <h3 className="text-lg font-semibold mb-4">Active Sessions ({sessions.length})</h3>

        {loading ? (
          <div className="text-center text-gray-400 py-8">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No active sessions</div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => (
              <div key={session._id} className="flex items-center justify-between p-3 bg-gray-900 rounded border border-gray-700">
                <div>
                  <p className="text-sm font-medium">{session.user_email || 'Unknown'}</p>
                  <p className="text-xs text-gray-400">{session.device_type || 'Unknown Device'}</p>
                </div>
                <button className="text-xs border border-red-600 text-red-400 px-3 py-1 rounded hover:bg-red-600/10">
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
