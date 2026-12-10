'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { Plus, Trash2, Edit, Code2, Zap, Clock, AlertCircle, Search, ExternalLink, MoreVertical, Terminal, BarChart2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'
import Editor from '@monaco-editor/react'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export interface EdgeFunction {
  id: string
  _id?: string
  function_id: string
  name: string
  label: string
  description?: string
  endpoint_url: string
  triggers: any
  timeout_ms: number
  memory_mb?: number
  language?: string
  environment?: string
  is_active?: boolean
  total_invocations: number
  total_errors: number
  avg_execution_time_ms?: number
  last_executed_at?: string
  created_at: string
}

export default function EdgeFunctionsPage() {
  const { activeProject } = useProject()
  const router = useRouter()
  const projectId = activeProject?.id

  const [functions, setFunctions] = useState<EdgeFunction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    label: '',
    description: '',
    language: 'typescript' as 'javascript' | 'typescript',
    code: 'export default async function(request, env, context) {\n  return { message: "Hello from the Edge!" };\n}',
    timeout_ms: 10000,
  })
  const [submitting, setSubmitting] = useState(false)

  const [deletingFunc, setDeletingFunc] = useState<EdgeFunction | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    if (projectId) {
      loadFunctions()
    } else {
      setLoading(false)
    }
  }, [projectId])

  const loadFunctions = async () => {
    if (!projectId) return
    try {
      setLoading(true)
      const res = await apiSvc.listFunctions(projectId)
      setFunctions(res.data.functions || [])
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch functions')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!projectId) return
    setSubmitting(true)
    try {
      const res = await apiSvc.createFunction(projectId, {
        ...formData,
        code: formData.language === 'typescript'
          ? 'export default async function(request, env, context) {\n  const name = "Edge";\n  return { message: `Hello from the ${name}!` };\n}'
          : 'export default async function(request, env, context) {\n  return { message: "Hello from the Edge!" };\n}'
      })
      const newFunc = res.data.function
      setShowCreateForm(false)
      router.push(`/edge-functions/${newFunc.id || newFunc._id}`)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create function')
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!projectId || !deletingFunc) return
    try {
      await apiSvc.deleteFunction(projectId, deletingFunc.id || (deletingFunc as any)._id)
      setFunctions(f => f.filter(x => x.id !== deletingFunc.id && (x as any)._id !== (deletingFunc as any)._id))
      setShowDeleteConfirm(false)
    } catch (err) {
      // toast error
    }
  }

  const totalInvocations = functions.reduce((t, f) => t + (f.total_invocations || 0), 0)
  const functionsWithLatency = functions.filter(f => f.avg_execution_time_ms && f.avg_execution_time_ms > 0)
  const avgLatency = functionsWithLatency.length > 0
    ? Math.round(functionsWithLatency.reduce((t, f) => t + (f.avg_execution_time_ms || 0), 0) / functionsWithLatency.length)
    : null

  const filteredFunctions = functions.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.label.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (!activeProject) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <Code2 className="w-12 h-12 text-white/20 mx-auto" />
          <h2 className="text-xl font-semibold text-white">No project selected</h2>
          <p className="text-white/40">Select a project to manage your edge functions</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1000px] mx-auto space-y-4 pb-20 pt-4 px-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
            <Zap className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight italic">
              Speed is <span className="text-blue-500">Relative.</span>
            </h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold italic">Edge Runtime Environment</p>
          </div>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95",
            showCreateForm ? "bg-white/10 text-white border border-white/20" : "bg-white text-black hover:bg-neutral-200"
          )}
        >
          {showCreateForm ? <Plus className="w-3.5 h-3.5 rotate-45 transition-transform" /> : <Plus className="w-3.5 h-3.5" />}
          {showCreateForm ? "Cancel" : "New Function"}
        </button>
      </div>

      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4"
          >
            <div className="glass rounded-xl border border-white/10 p-5 bg-gradient-to-br from-blue-500/5 to-transparent">
              <div className="flex items-center justify-between mb-4">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-bold text-white uppercase tracking-tight">Deploy New Protocol</h2>
                  <p className="text-[10px] text-white/40 font-medium">Serverless logic with zero global latency.</p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-white/40">Function Identifer</label>
                    <input
                      required
                      placeholder="e.g. handle-payment"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase().replace(/ /g, '-') })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 text-white focus:ring-1 focus:ring-blue-500/50 outline-none transition-all font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-white/40">Public Label</label>
                    <input
                      required
                      placeholder="e.g. Handle Payment"
                      value={formData.label}
                      onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 text-white focus:ring-1 focus:ring-blue-500/50 outline-none transition-all font-bold text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-white/40">Runtime Engine</label>
                    <div className="flex gap-2">
                      {['typescript', 'javascript'].map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setFormData({ ...formData, language: lang as any })}
                          className={cn(
                            "flex-1 py-1.5 rounded-lg border transition-all font-bold capitalize text-[10px]",
                            formData.language === lang
                              ? "bg-blue-500 border-blue-400 text-white"
                              : "bg-white/5 border border-white/10 text-white/40 hover:border-white/20"
                          )}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-white/40">Description</label>
                    <input
                      placeholder="Brief logic summary..."
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 text-white focus:ring-1 focus:ring-blue-500/50 outline-none transition-all text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-white text-black px-5 py-2 rounded-lg font-bold text-xs hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    {submitting ? 'Deploying...' : 'Deploy to Edge'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Quick View */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total Functions', value: functions.length, icon: Code2, color: 'text-blue-400' },
          { label: 'Total Invocations', value: totalInvocations.toLocaleString(), icon: Zap, color: 'text-yellow-400' },
          { label: 'Avg System Latency', value: avgLatency ? `${avgLatency}ms` : '--', icon: Clock, color: 'text-purple-400' },
        ].map((stat, i) => (
          <div key={i} className="glass border border-white/5 rounded-xl p-3 flex items-center gap-3 transition-all hover:border-white/10">
            <div className={cn("w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center", stat.color)}>
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-white/20 text-[10px] font-bold uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-sm font-bold text-white leading-none mt-1">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="space-y-4">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20 group-focus-within:text-blue-400 transition-colors" />
          <input
            type="text"
            placeholder="Search functions by name or label..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-10 pr-3 text-white placeholder:text-white/10 focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all text-xs"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredFunctions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <AnimatePresence mode="popLayout">
              {filteredFunctions.map((func) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={func.id || func._id}
                  onClick={() => router.push(`/edge-functions/${func.id || func._id}`)}
                  className="glass border border-white/10 rounded-xl p-4 hover:border-blue-500/30 hover:bg-white/[0.03] transition-all cursor-pointer group flex flex-col h-full relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/40 group-hover:bg-blue-500 transition-colors" />

                  <div className="flex items-center justify-between mb-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border",
                        func.language === 'typescript' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                      )}>
                        {func.language || 'JS'}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeletingFunc(func)
                          setShowDeleteConfirm(true)
                        }}
                        className="p-1 rounded-md hover:bg-red-500/10 text-white/10 hover:text-red-500 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-grow">
                    <h3 className="text-xs font-bold text-white uppercase tracking-tight truncate">{func.label}</h3>
                    <p className="text-[10px] font-mono text-white/30 mb-2 truncate">{func.name}</p>
                    <p className="text-[11px] text-white/50 line-clamp-2 leading-relaxed h-8">
                      {func.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] uppercase tracking-widest text-white/20 font-bold mb-0.5">Invocations</p>
                      <p className="text-xs font-bold text-white">{(func.total_invocations || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-widest text-white/20 font-bold mb-0.5">Latent (Avg)</p>
                      <p className="text-xs font-bold text-blue-400">{func.avg_execution_time_ms ? `${func.avg_execution_time_ms}ms` : '--'}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="glass border border-white/10 rounded-xl p-10 text-center space-y-4">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center mx-auto text-white/10">
              <Zap className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">No functions found</h3>
              <p className="text-[11px] text-white/40">Initialize your first low-latency endpoint.</p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-white text-black px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-neutral-200 transition-all inline-flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" /> Create Function
            </button>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm glass border border-white/10 rounded-xl p-5 space-y-4 overflow-hidden"
            >
              <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-500 mb-2">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-sm font-bold text-white uppercase">Destroy Function</h3>
                <p className="text-[11px] text-white/40 leading-relaxed">
                  Permanently remove <span className="text-red-400 font-mono">{deletingFunc?.name}</span>? This action is irreversible.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-1.5 rounded-lg font-bold text-white/20 hover:text-white hover:bg-white/5 text-xs transition-all uppercase"
                >
                  Keep
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 bg-red-500 text-white py-1.5 rounded-lg font-bold text-xs hover:bg-red-600 transition-all active:scale-95 uppercase"
                >
                  Destroy
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}