'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
    Cloud,
    Search,
    Upload,
    File,
    FileText,
    Image as ImageIcon,
    Video,
    MoreVertical,
    Download,
    Trash2,
    Plus,
    FolderPlus,
    Database,
    HardDrive,
    Info,
    RefreshCw,
    X,
    FileArchive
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

export default function StoragePage() {
    const { activeProject } = useProject()
    const [searchQuery, setSearchQuery] = useState('')
    const [isUploading, setIsUploading] = useState(false)
    const [files, setFiles] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [deletingFileId, setDeletingFileId] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (activeProject) {
            fetchFiles()
        }
    }, [activeProject])

    const fetchFiles = async () => {
        if (!activeProject?.id) return
        const projectId = activeProject.id
        try {
            setLoading(true)
            const res = await apiSvc.listFiles(projectId)
            setFiles(res.data)
        } catch (error) {
            console.error('Failed to fetch files:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file || !activeProject?.id) return

        const projectId = activeProject.id
        setIsUploading(true)
        const formData = new FormData()
        formData.append('file', file)

        try {
            await apiSvc.uploadFile(projectId, formData)
            await fetchFiles()
        } catch (error) {
            console.error('Upload failed:', error)
        } finally {
            setIsUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleDelete = (fileId: string) => {
        setDeletingFileId(fileId)
        setShowDeleteConfirm(true)
    }

    const performDelete = async () => {
        if (!activeProject?.id || !deletingFileId) return
        const projectId = activeProject.id
        try {
            setIsDeleting(true)
            await apiSvc.deleteFile(projectId, deletingFileId)
            setFiles(files.filter(f => f._id !== deletingFileId))
            setShowDeleteConfirm(false)
        } catch (error) {
            console.error('Delete failed:', error)
        } finally {
            setIsDeleting(false)
            setDeletingFileId(null)
        }
    }

    const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    const getFileIcon = (mime: string) => {
        if (mime.includes('image')) return <ImageIcon className="w-4 h-4 text-blue-400" />
        if (mime.includes('video')) return <Video className="w-4 h-4 text-purple-400" />
        if (mime.includes('pdf')) return <FileText className="w-4 h-4 text-orange-400" />
        if (mime.includes('zip') || mime.includes('archive')) return <FileArchive className="w-4 h-4 text-yellow-400" />
        return <File className="w-4 h-4 text-[#666]" />
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-[#1f1f1f] rounded-lg text-center mt-10">
                <Cloud className="w-12 h-12 text-[#333] mb-6" />
                <h2 className="text-xl font-bold mb-2">File Storage</h2>
                <p className="text-[#666] max-w-sm mx-auto text-sm">Select a project to manage its file assets, CDN distribution, and storage buckets.</p>
            </div>
        )
    }

    const filteredFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0)
    const usagePercent = Math.min(100, (totalSize / (1024 * 1024 * 1024)) * 100) // Assuming 1GB limit for display

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20 px-4 sm:px-0">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">File Storage</h2>
                    <p className="text-[#666] text-sm mt-1">
                        Secure object storage and asset management for <span className="text-white font-medium">{activeProject.name}</span>.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleUpload}
                        className="hidden"
                    />
                    <button
                        onClick={() => fetchFiles()}
                        className="p-2 bg-black border border-[#1f1f1f] rounded text-[#888] hover:text-white transition-all"
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="button-primary px-4 py-2 flex items-center gap-2"
                    >
                        {isUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {isUploading ? 'Uploading...' : 'Upload Files'}
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Stats Sidebar */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="v-card bg-gradient-to-br from-black to-[#050505]">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-sm font-bold flex items-center gap-2">
                                <HardDrive className="w-4 h-4 text-[#444]" />
                                Usage
                            </h3>
                            <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{usagePercent.toFixed(1)}% Used</span>
                        </div>
                        <div className="space-y-4">
                            <div className="h-2 bg-[#111] rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${usagePercent}%` }}></div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="text-[#444]">Used: {formatSize(totalSize)}</span>
                                <span className="text-[#444]">Limit: 1 GB</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-5 border border-[#1f1f1f] rounded-lg bg-[#050505] space-y-4">
                        <h4 className="text-[11px] font-bold text-[#444] uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Database className="w-3.5 h-3.5" />
                            Storage Engine
                        </h4>
                        <div className="flex items-center justify-between group cursor-pointer">
                            <div>
                                <p className="text-xs font-bold text-white">CloudSpak S3</p>
                                <p className="text-[10px] text-[#444]">Default Managed</p>
                            </div>
                            <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>
                        </div>
                    </div>
                </div>

                {/* File Browser */}
                <div className="lg:col-span-3 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" />
                            <input
                                type="text"
                                placeholder="Search assets..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="v-input pl-10 h-10 w-full"
                            />
                        </div>
                    </div>

                    <div className="border border-[#1f1f1f] rounded-lg overflow-hidden bg-[#050505]">
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left min-w-[600px]">
                                <thead className="bg-[#0a0a0a] border-b border-[#1f1f1f]">
                                    <tr>
                                        <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Asset Name</th>
                                        <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Size</th>
                                        <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Type</th>
                                        <th className="px-6 py-3 text-[11px] font-bold text-[#444] uppercase tracking-wider">Storage</th>
                                        <th className="px-6 py-3 text-right"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1f1f1f]">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <RefreshCw className="w-8 h-8 text-[#1f1f1f] animate-spin mx-auto mb-4" />
                                                <p className="text-xs font-bold text-[#333] uppercase tracking-widest">Scanning Storage...</p>
                                            </td>
                                        </tr>
                                    ) : filteredFiles.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <Cloud className="w-8 h-8 text-[#1f1f1f] mx-auto mb-4" />
                                                <p className="text-xs font-bold text-[#333] uppercase tracking-widest">No assets found</p>
                                            </td>
                                        </tr>
                                    ) : filteredFiles.map((file) => (
                                        <tr key={file._id} className="hover:bg-white/[0.02] transition-colors group cursor-default">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-9 h-9 bg-black border border-[#1f1f1f] rounded flex items-center justify-center shrink-0">
                                                        {getFileIcon(file.mime_type || '')}
                                                    </div>
                                                    <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors uppercase tracking-tight truncate max-w-[200px]">{file.name}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-[12px] font-medium text-[#666]">{formatSize(file.size)}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-[10px] font-black text-[#444] uppercase tracking-widest bg-[#111] px-1.5 py-0.5 rounded border border-[#1f1f1f]">
                                                    {file.mime_type?.split('/')[1] || 'FILE'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-[12px] font-medium text-[#444]">S3 Standard</span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <a href={file.url} target="_blank" rel="noreferrer" className="p-2 text-[#444] hover:text-white transition-colors">
                                                        <Download className="w-4 h-4" />
                                                    </a>
                                                    <button
                                                        onClick={() => handleDelete(file._id)}
                                                        className="p-2 text-[#444] hover:text-red-500 transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="p-8 border border-dashed border-[#1f1f1f] rounded-lg flex flex-col items-center justify-center bg-black/50 group hover:border-[#333] transition-colors cursor-pointer"
                    >
                        <Upload className="w-10 h-10 text-[#1a1a1a] group-hover:text-[#333] transition-colors mb-4" />
                        <p className="text-sm font-bold text-[#333] group-hover:text-[#666] transition-colors">Click or drag assets here to upload</p>
                        <p className="text-[10px] text-[#222] mt-2 group-hover:text-[#333] transition-colors uppercase tracking-widest font-black">Max file size: 10MB</p>
                    </div>
                </div>
            </div>

            <ConfirmationToast
                show={showDeleteConfirm}
                title="Delete Asset"
                message="Are you sure you want to permanently delete this file? This action cannot be undone."
                onConfirm={performDelete}
                onCancel={() => {
                    setShowDeleteConfirm(false)
                    setDeletingFileId(null)
                }}
                confirmText="Delete"
                isLoading={isDeleting}
            />
        </div>
    )
}
