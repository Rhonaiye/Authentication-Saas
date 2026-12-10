'use client'

import { useProject } from '@/context/ProjectContext'

export default function HostedUIPage() {
  const { activeProject } = useProject()

  if (!activeProject) {
    return <div className="text-center text-gray-400">Select a project to configure Hosted UI</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Hosted UI</h1>
        <p className="text-sm text-gray-400">
          Configure and customize your branded login page
        </p>
      </div>

      <div className="v-card p-6">
        <h3 className="text-lg font-semibold mb-4">Branding Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Primary Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                defaultValue="#000000"
                className="w-12 h-12 rounded cursor-pointer border border-gray-700"
              />
              <input
                type="text"
                defaultValue="#000000"
                className="v-input flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Accent Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                defaultValue="#3b82f6"
                className="w-12 h-12 rounded cursor-pointer border border-gray-700"
              />
              <input
                type="text"
                defaultValue="#3b82f6"
                className="v-input flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Logo URL</label>
            <input
              type="url"
              placeholder="https://example.com/logo.png"
              className="v-input w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:border-cyan-500"
            />
          </div>

          <div className="pt-4 border-t border-gray-700">
            <button className="button-primary px-6 py-2 font-medium">Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  )
}
