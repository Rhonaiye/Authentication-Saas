'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import api from '@/lib/api'
import { storeTokens, clearAuthTokens, getAccessToken } from '@/lib/authUtils'

interface User {
    id: string
    name: string
    email: string
    role: string
    is_verified: boolean
    two_factor_enabled?: boolean
}

interface AuthContextType {
    user: User | null
    loading: boolean
    isAuthenticated: boolean
    logout: () => Promise<void>
    checkAuth: () => void
    require2FA: boolean
    set2FAReason: (requiresOtp: boolean) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [require2FA, setRequire2FA] = useState(false)
    const router = useRouter()
    const pathname = usePathname()

    const checkAuth = () => {
        const storedUser = localStorage.getItem('user')
        const token = getAccessToken()
        const tempToken2FA = localStorage.getItem('tempToken2FA')

        if (storedUser && token) {
            setUser(JSON.parse(storedUser))
            setRequire2FA(false)
        } else if (tempToken2FA) {
            // User is in 2FA verification step
            setRequire2FA(true)
        } else {
            setUser(null)
            setRequire2FA(false)
        }
        setLoading(false)
    }

    useEffect(() => {
        checkAuth()
    }, [])

    // Protection logic
    useEffect(() => {
        if (!loading) {
            const isAuthPage = pathname.startsWith('/login') ||
                pathname.startsWith('/signup') ||
                (pathname.startsWith('/auth') && !pathname.startsWith('/authentication') && !pathname.startsWith('/hosted'))

            const is2FAPage = pathname.includes('/2fa') || pathname.includes('/otp')

            const isProtectedPage = pathname.startsWith('/dashboard') ||
                pathname.startsWith('/resources') ||
                pathname.startsWith('/settings') ||
                pathname.startsWith('/webhooks') ||
                pathname.startsWith('/explorer') ||
                pathname.startsWith('/chat') ||
                pathname.startsWith('/notifications') ||
                pathname.startsWith('/export') ||
                pathname.startsWith('/authentication') ||
                pathname.startsWith('/analytics') ||
                pathname.startsWith('/api-keys') ||
                pathname.startsWith('/billing') ||
                pathname.startsWith('/collaborators') ||
                pathname.startsWith('/edge-functions') ||
                pathname.startsWith('/logs') ||
                pathname.startsWith('/project-settings') ||
                pathname.startsWith('/realtime') ||
                pathname.startsWith('/storage')

            // If on 2FA page, user should have tempToken
            if (is2FAPage && !require2FA && !user) {
                router.push('/login')
            }
            // If on protected page, need full auth
            else if (isProtectedPage && !user) {
                router.push('/login')
            }
            // If authenticated, redirect away from auth pages
            else if (isAuthPage && user && !is2FAPage) {
                router.push('/dashboard')
            }
        }
    }, [user, loading, pathname, router, require2FA])

    const logout = async () => {
        try {
            await api.post('/auth/logout')
        } catch (error) {
            console.error('Logout error:', error)
        } finally {
            clearAuthTokens()
            setUser(null)
            setRequire2FA(false)
            router.push('/login')
        }
    }

    const set2FAReason = (requiresOtp: boolean) => {
        setRequire2FA(requiresOtp)
    }

    return (
        <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, logout, checkAuth, require2FA, set2FAReason }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
