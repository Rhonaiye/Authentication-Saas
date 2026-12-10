'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '@/lib/api'

export interface Project {
    id: string
    name: string
    description?: string
    database_mode: string
    api_key: string
    jwt_secret: string
    is_active: boolean
    settings: any
    createdAt: string
}

interface ProjectContextType {
    projects: Project[]
    activeProject: Project | null
    loading: boolean
    error: string | null
    setActiveProject: (project: Project | null) => void
    refreshProjects: () => Promise<void>
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined)

export const ProjectProvider = ({ children }: { children: ReactNode }) => {
    const [projects, setProjects] = useState<Project[]>([])
    const [activeProject, setActiveProjectState] = useState<Project | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchProjects = async () => {
        try {
            setLoading(true)
            const res = await api.get('/projects')
            const fetchedProjects = res.data.projects || []
            setProjects(fetchedProjects)

            // Load last active project from storage or default to first
            const storedId = localStorage.getItem('activeProjectId')
            if (fetchedProjects.length > 0) {
                const toSelect = fetchedProjects.find((p: Project) => p.id === storedId) || fetchedProjects[0]
                setActiveProjectState(toSelect)
            } else {
                setActiveProjectState(null)
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to load projects')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        // Only fetch if token is available
        const token = localStorage.getItem('accessToken')
        if (token) {
            fetchProjects()
        } else {
            setLoading(false)
        }
    }, [])

    const setActiveProject = (project: Project | null) => {
        setActiveProjectState(project)
        if (project) {
            localStorage.setItem('activeProjectId', project.id)
        } else {
            localStorage.removeItem('activeProjectId')
        }
    }

    return (
        <ProjectContext.Provider
            value={{
                projects,
                activeProject,
                loading,
                error,
                setActiveProject,
                refreshProjects: fetchProjects
            }}
        >
            {children}
        </ProjectContext.Provider>
    )
}

export const useProject = () => {
    const context = useContext(ProjectContext)
    if (context === undefined) {
        throw new Error('useProject must be used within a ProjectProvider')
    }
    return context
}
