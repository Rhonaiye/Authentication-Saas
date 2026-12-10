'use client'

import { useProject } from '@/context/ProjectContext'
import { useState, useEffect } from 'react'
import { apiSvc } from '@/lib/api'

export default function SecurityPage() {
  const { activeProject } = useProject()
  const [activity, setActivity] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeProject) {
      fetchActivity()
    }
  }, [activeProject])

  const fetchActivity = async () => {
    if (!activeProject) return
    try {
      setLoading(true)
      const res = await apiSvc.listSuspiciousActivity(activeProject.id)
      setActivity(res.data.activities || [])
    } catch (error) {
      console.error('Failed to fetch security activity:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!activeProject) {
    return <div className="text-center text-gray-400">Select a project to view security</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Security</h1>
        <p className="text-sm text-gray-400">
          Monitor suspicious activity and security events
        </p>
      </div>

      <div className="v-card p-6">
        <h3 className="text-lg font-semibold mb-4">Suspicious Activity ({activity.length})</h3>

        {loading ? (
          <div className="text-center text-gray-400 py-8">Loading activity...</div>
        ) : activity.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No suspicious activity detected</div>
        ) : (
          <div className="space-y-2">
            {activity.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-gray-900 rounded border border-yellow-700/30">
                <div>
                  <p className="text-sm font-medium">{item.type || 'Security Event'}</p>
                  <p className="text-xs text-gray-400">{item.description}</p>
                </div>
                <span className="text-xs text-yellow-600 bg-yellow-900/20 px-2 py-1 rounded">Alert</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
