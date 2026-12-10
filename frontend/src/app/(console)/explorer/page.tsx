'use client'

import React, { useState, useEffect } from 'react'
import {
    Code2,
    Copy,
    Database,
    Globe,
    CheckCircle2,
    Search,
    ExternalLink,
    FileJson,
    RotateCcw,
    Play,
    UserCircle,
    Send,
    Terminal,
    Eye
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export default function ExplorerPage() {
    const { activeProject, refreshProjects } = useProject()
    const [resources, setResources] = useState<any[]>([])
    const [selectedResource, setSelectedResource] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [isRotating, setIsRotating] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)
    const [copiedContent, setCopiedContent] = useState<string | null>(null)

    // Testing State
    const [activeTestId, setActiveTestId] = useState<number | null>(null)
    const [testInput, setTestInput] = useState<string>('{}')
    const [testParams, setTestParams] = useState<Record<string, string>>({})
    const [testResponse, setTestResponse] = useState<any>(null)
    const [testLoading, setTestLoading] = useState(false)
    const [testUser, setTestUser] = useState<string>('')
    const [projectUsers, setProjectUsers] = useState<any[]>([])

    useEffect(() => {
        if (activeProject) {
            fetchResources()
            fetchProjectUsers()
        }
    }, [activeProject])

    const fetchProjectUsers = async () => {
        try {
            const res = await apiSvc.listAppUsers(activeProject!.id)
            setProjectUsers(res.data.data || [])
        } catch (error) {
            console.error('Failed to fetch project users:', error)
        }
    }

    const fetchResources = async () => {
        try {
            setLoading(true)
            const res = await apiSvc.listResources(activeProject!.id)
            const found = res.data.data || []
            setResources(found)
            if (found.length > 0 && !selectedResource) {
                setSelectedResource(found[0])
            }
        } catch (error) {
            console.error('Failed to fetch resources for explorer:', error)
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = (text: string, type: string) => {
        navigator.clipboard.writeText(text)
        setCopiedContent(type)
        setTimeout(() => setCopiedContent(null), 2000)
    }

    const handleRotateKey = () => {
        if (!activeProject) return
        setShowConfirm(true)
    }

    const performRotation = async () => {
        if (!activeProject) return
        try {
            setIsRotating(true)
            setShowConfirm(false)
            await apiSvc.rotateProjectApiKey(activeProject.id)
            await refreshProjects()
        } catch (error) {
            console.error('Failed to rotate API key:', error)
            alert('Failed to regenerate API key. Please try again.')
        } finally {
            setIsRotating(false)
        }
    }

    const handleTryItOut = async (ep: any, idx: number) => {
        if (activeTestId === idx) {
            setActiveTestId(null)
            setTestResponse(null)
            return
        }

        setActiveTestId(idx)
        setTestResponse(null)

        // Initialize default body if POST/PUT
        if (ep.method === 'POST' || ep.method === 'PUT') {
            const defaultBody: Record<string, any> = {}
            selectedResource.fields.forEach((f: any) => {
                if (!f.hidden && f.name !== 'password') {
                    defaultBody[f.name] = f.type === 'string' ? '' : f.type === 'number' ? 0 : f.type === 'boolean' ? false : null
                }
            })
            setTestInput(JSON.stringify(defaultBody, null, 2))
        } else {
            setTestInput('{}')
        }
    }

    const executeRequest = async (ep: any) => {
        setTestLoading(true)
        setTestResponse(null)
        try {
            let body = {}
            if (ep.method === 'POST' || ep.method === 'PUT') {
                body = JSON.parse(testInput)
            }

            // Construct URL with params (very basic replacement)
            let path = ep.path
            Object.entries(testParams).forEach(([key, val]) => {
                path = path.replace(`:${key}`, val)
            })

            // If it's a list request and we have search term or pagination, add query params
            const query: any = { ...testParams }

            let res
            const config: any = {
                headers: {
                    'Authorization': `Bearer ${activeProject!.api_key}`
                }
            }

            // If "Test as User" is enabled, we'd ideally use a project user token
            // For now, we'll simulate or add a header if the backend supports it for testing
            if (testUser) {
                config.headers['X-Test-User-Id'] = testUser
            }

            const fullUrl = `${baseUrl}${path}`

            // We use direct fetch or Axios to show real response
            // For simplicity, let's use the apiSvc if it has the generic methods
            // Re-using the list/create/etc methods
            if (ep.method === 'GET') {
                if (path.includes('/:id')) {
                    const id = testParams.id
                    res = await apiSvc.listResourceData(activeProject!.id, selectedResource.name, activeProject!.api_key, { id })
                } else {
                    res = await apiSvc.listResourceData(activeProject!.id, selectedResource.name, activeProject!.api_key, query)
                }
            } else if (ep.method === 'POST') {
                res = await apiSvc.createResourceData(activeProject!.id, selectedResource.name, body, activeProject!.api_key)
            } else if (ep.method === 'PUT') {
                const id = testParams.id
                res = await apiSvc.updateResourceData(activeProject!.id, selectedResource.name, id, body, activeProject!.api_key)
            } else if (ep.method === 'DELETE') {
                const id = testParams.id
                res = await apiSvc.deleteResourceData(activeProject!.id, selectedResource.name, id, activeProject!.api_key)
            }

            setTestResponse(res?.data || { message: 'Success (No data returned)' })
        } catch (error: any) {
            setTestResponse(error.response?.data || { error: error.message })
        } finally {
            setTestLoading(false)
        }
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <Globe className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">No Active Project</h2>
                <p className="text-[#666] max-w-sm mx-auto mb-8 text-sm">Please select a project to explore its API endpoints.</p>
            </div>
        )
    }

    const baseUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'}/projects/${activeProject.id}/resources`
    const swaggerUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'}/projects/${activeProject.id}/docs?apiKey=${activeProject.api_key}`

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">API Explorer</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Interactive documentation for <span className="text-white font-medium">{activeProject.name}</span> endpoints.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <a
                        href={swaggerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-[#111] hover:bg-[#161616] border border-[#1f1f1f] text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    >
                        <FileJson className="w-4 h-4 text-[#888]" />
                        Open Swagger Spec
                        <ExternalLink className="w-3 h-3 text-[#444]" />
                    </a>
                </div>
            </header>

            {/* API Key Section */}
            <div className="p-6 bg-[#050505] border border-[#1f1f1f] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-bold">Project API Key</h3>
                    </div>
                    <p className="text-[#666] text-[12px]">Use this key to authenticate your server-side requests.</p>
                </div>
                <div className="flex items-center gap-2 bg-[#0a0a0a] border border-[#1f1f1f] pl-4 pr-2 py-2 rounded-lg group">
                    <code className="text-[#888] text-[13px] font-mono group-hover:text-white transition-colors">
                        {activeProject.api_key.substring(0, 8)}********************************
                    </code>
                    <div className="flex items-center gap-1 ml-4 border-l border-[#1f1f1f] pl-2">
                        <button
                            onClick={() => copyToClipboard(activeProject.api_key, 'api-key')}
                            title="Copy API Key"
                            className="p-1.5 hover:bg-[#1f1f1f] rounded-md transition-colors text-[#444] hover:text-white"
                        >
                            {copiedContent === 'api-key' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                            onClick={handleRotateKey}
                            disabled={isRotating}
                            title="Regenerate API Key"
                            className={cn(
                                "p-1.5 hover:bg-[#1f1f1f] rounded-md transition-colors text-[#444] hover:text-red-400",
                                isRotating && "animate-spin text-white"
                            )}
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar - Resource List */}
                <div className="lg:col-span-1 border border-[#1f1f1f] rounded-lg h-fit bg-[#050505]">
                    <div className="p-4 border-b border-[#1f1f1f] flex items-center gap-2">
                        <Search className="w-3.5 h-3.5 text-[#444]" />
                        <span className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Resources</span>
                    </div>
                    <div className="p-2 space-y-1">
                        {loading ? (
                            <div className="p-4 text-[#444] text-[12px] font-medium animate-pulse">Syncing catalog...</div>
                        ) : resources.length === 0 ? (
                            <div className="p-4 text-[#444] text-[12px] font-medium italic">No resources found.</div>
                        ) : (
                            resources.map(res => (
                                <button
                                    key={res._id}
                                    onClick={() => setSelectedResource(res)}
                                    className={cn(
                                        "w-full text-left px-3 py-2 rounded text-[13px] font-medium transition-all flex items-center gap-3",
                                        selectedResource?._id === res._id ? "bg-white text-black font-semibold" : "text-[#666] hover:text-[#aaa] hover:bg-[#111]"
                                    )}
                                >
                                    <Database className={cn("w-3.5 h-3.5", selectedResource?._id === res._id ? "text-black" : "text-[#333]")} />
                                    {res.displayName}
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-3">
                    <AnimatePresence mode="wait">
                        {selectedResource ? (
                            <motion.div
                                key={selectedResource._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-10"
                            >
                                {/* Resource Header */}
                                <div className="pb-6 border-b border-[#1f1f1f]">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="text-xl font-bold">{selectedResource.displayName}</h3>
                                        <span className="text-[10px] bg-[#111] text-[#666] border border-[#1f1f1f] px-1.5 py-0.5 rounded font-bold uppercase italic">v1.0</span>
                                    </div>
                                    <p className="text-[#666] text-[13px]">{selectedResource.description || `Endpoints to manage ${selectedResource.name} collection.`}</p>
                                </div>

                                {/* Endpoint List */}
                                <div className="space-y-12">
                                    {[
                                        { method: 'GET', path: `/${selectedResource.name}`, desc: `List all ${selectedResource.displayName} records.` },
                                        { method: 'POST', path: `/${selectedResource.name}`, desc: `Create a new ${selectedResource.displayName} entry.` },
                                        { method: 'GET', path: `/${selectedResource.name}/:id`, desc: selectedResource.lookupField ? `Fetch by ID or ${selectedResource.lookupField}.` : `Fetch a specific ${selectedResource.displayName} by ID.` },
                                        { method: 'PUT', path: `/${selectedResource.name}/:id`, desc: selectedResource.lookupField ? `Update by ID or ${selectedResource.lookupField}.` : `Update an existing ${selectedResource.displayName}.` },
                                        { method: 'DELETE', path: `/${selectedResource.name}/:id`, desc: selectedResource.lookupField ? `Delete by ID or ${selectedResource.lookupField}.` : `Delete a ${selectedResource.displayName} permanently.` },
                                    ].filter(ep => {
                                        if ((selectedResource.name === 'users' || selectedResource.name === 'user') && ep.method === 'POST') {
                                            return false
                                        }
                                        return true
                                    }).map((ep, idx) => (
                                        <div key={idx} className="space-y-4">
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-3">
                                                        <span className={cn(
                                                            "text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase",
                                                            ep.method === 'GET' ? "bg-green-500/5 text-green-500 border-green-500/10" :
                                                                ep.method === 'POST' ? "bg-blue-500/5 text-blue-500 border-blue-500/10" :
                                                                    ep.method === 'PUT' ? "bg-orange-500/5 text-orange-500 border-orange-500/10" :
                                                                        "bg-red-500/5 text-red-500 border-red-500/10"
                                                        )}>
                                                            {ep.method}
                                                        </span>
                                                        <code className="text-white text-[13px] font-mono">{ep.path}</code>
                                                    </div>
                                                    <p className="text-[#666] text-[12px] font-medium">{ep.desc}</p>
                                                </div>
                                                <button
                                                    onClick={() => handleTryItOut(ep, idx)}
                                                    className={cn(
                                                        "flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all",
                                                        activeTestId === idx ? "bg-white text-black" : "bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20"
                                                    )}
                                                >
                                                    <Play className="w-3 h-3" />
                                                    {activeTestId === idx ? 'Close Test' : 'Try it out'}
                                                </button>
                                            </div>

                                            {/* Interactive Test Form */}
                                            {activeTestId === idx && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    className="border border-blue-500/20 rounded-lg overflow-hidden bg-blue-500/[0.02] p-5 space-y-6"
                                                >
                                                    <div className="flex flex-col md:flex-row gap-6">
                                                        <div className="flex-1 space-y-4">
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="text-[11px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2">
                                                                    <Terminal className="w-3.5 h-3.5" /> Request Configuration
                                                                </h4>

                                                                {/* Test as User Toggle */}
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-[10px] font-bold text-[#444] uppercase">Test as User:</span>
                                                                    <select
                                                                        value={testUser}
                                                                        onChange={e => setTestUser(e.target.value)}
                                                                        className="bg-black border border-[#1f1f1f] text-[11px] px-2 py-1 rounded outline-none text-[#888] focus:border-blue-500/50"
                                                                    >
                                                                        <option value="">Full Project Access (API Key)</option>
                                                                        {projectUsers.map(u => (
                                                                            <option key={u._id} value={u._id}>{u.email}</option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            </div>

                                                            {ep.path.includes(':id') && (
                                                                <div className="space-y-1.5">
                                                                    <label className="text-[10px] font-bold text-[#444] uppercase tracking-tighter">Resource ID (:id)</label>
                                                                    <input
                                                                        type="text"
                                                                        value={testParams.id || ''}
                                                                        onChange={e => setTestParams({ ...testParams, id: e.target.value })}
                                                                        placeholder="Enter ID..."
                                                                        className="v-input w-full !bg-black"
                                                                    />
                                                                </div>
                                                            )}

                                                            {(ep.method === 'POST' || ep.method === 'PUT') && (
                                                                <div className="space-y-1.5">
                                                                    <label className="text-[10px] font-bold text-[#444] uppercase tracking-tighter">Request Body (JSON)</label>
                                                                    <textarea
                                                                        value={testInput}
                                                                        onChange={e => setTestInput(e.target.value)}
                                                                        rows={8}
                                                                        className="v-input w-full font-mono text-[11px] !bg-black resize-none"
                                                                    />
                                                                </div>
                                                            )}

                                                            <button
                                                                onClick={() => executeRequest(ep)}
                                                                disabled={testLoading}
                                                                className="w-full bg-blue-500 text-white py-2.5 rounded font-black text-[11px] uppercase tracking-widest hover:bg-blue-600 transition-all flex items-center justify-center gap-2"
                                                            >
                                                                <Send className={cn("w-3.5 h-3.5", testLoading && "animate-pulse")} />
                                                                {testLoading ? 'Executing...' : 'Execute Request'}
                                                            </button>
                                                        </div>

                                                        {/* Response View */}
                                                        <div className="flex-1 space-y-4">
                                                            <h4 className="text-[11px] font-bold text-green-400 uppercase tracking-widest flex items-center gap-2">
                                                                <Eye className="w-3.5 h-3.5" /> Response Window
                                                            </h4>
                                                            <div className="bg-[#020202] border border-[#1f1f1f] rounded p-4 h-[300px] overflow-auto custom-scrollbar">
                                                                {testResponse ? (
                                                                    <pre className="text-[11px] font-mono text-green-500/80 leading-relaxed">
                                                                        {JSON.stringify(testResponse, null, 2)}
                                                                    </pre>
                                                                ) : (
                                                                    <div className="h-full flex flex-col items-center justify-center opacity-20 text-center px-8">
                                                                        <Play className="w-8 h-8 mb-4" />
                                                                        <p className="text-[11px] font-bold uppercase tracking-widest">Awaiting Execution</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}

                                            <div className="bg-[#050505] border border-[#1f1f1f] rounded-lg overflow-hidden group relative">
                                                <div className="px-4 py-2 border-b border-[#1f1f1f] flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-[#444] uppercase tracking-widest">Example CURL</span>
                                                    <button
                                                        onClick={() => copyToClipboard(`curl -X ${ep.method} ${baseUrl}${ep.path} -H "Authorization: Bearer ${activeProject.api_key}"`, `curl-${idx}`)}
                                                        className="text-[#444] hover:text-white transition-colors"
                                                    >
                                                        {copiedContent === `curl-${idx}` ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                                                    </button>
                                                </div>
                                                <div className="p-5 overflow-x-auto">
                                                    <pre className="text-[11px] font-mono text-[#888] whitespace-pre leading-relaxed">
                                                        {`curl -X ${ep.method} ${baseUrl}${ep.path} \\
  -H "Authorization: Bearer ${activeProject.api_key}" \\
  ${ep.method === 'POST' || ep.method === 'PUT' ? `-H "Content-Type: application/json" \\
  -d '{
${selectedResource.fields.map((f: any) => `    "${f.name}": ${f.type === 'string' ? '"..."' : f.type === 'number' ? '0' : 'true'}`).join(',\n')}
  }'` : ''}`}
                                                    </pre>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center">
                                <Code2 className="w-12 h-12 text-[#333] mb-6" />
                                <h3 className="text-lg font-bold">Select a Resource</h3>
                                <p className="text-[#666] text-sm mt-1">Select a data model from the sidebar to see detailed API documentation.</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <ConfirmationToast
                show={showConfirm}
                title="Regenerate API Key"
                message="All previous keys for this project will become invalid immediately. Are you sure you want to proceed?"
                onConfirm={performRotation}
                onCancel={() => setShowConfirm(false)}
                confirmText="Regenerate"
                isLoading={isRotating}
            />
        </div >
    )
}
