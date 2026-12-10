'use client'

import { useProject } from '@/context/ProjectContext'
import { useState, useEffect } from 'react'
import { apiSvc } from '@/lib/api'

export default function DirectoryPage() {
  const { activeProject } = useProject()
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeProject) {
      fetchUsers()
    }
  }, [activeProject])

  const fetchUsers = async () => {
    if (!activeProject) return
    try {
      setLoading(true)
      const res = await apiSvc.listAppUsers(activeProject.id)
      setUsers(res.data.users || [])
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!activeProject) {
    return <div className="text-center text-gray-400">Select a project to view users</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">User Directory</h1>
        <p className="text-sm text-gray-400">
          Manage and provision users for your application
        </p>
      </div>

      <div className="v-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Users ({users.length})</h3>
          <button className="button-primary px-4 py-2 text-sm">Add User</button>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-8">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No users yet</div>
        ) : (
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user._id} className="flex items-center justify-between p-3 bg-gray-900 rounded border border-gray-700">
                <div>
                  <p className="text-sm font-medium">{user.name || 'Unknown'}</p>
                  <p className="text-xs text-gray-400">{user.email}</p>
                </div>
                <div className="text-xs text-gray-500">
                  {new Date(user.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
