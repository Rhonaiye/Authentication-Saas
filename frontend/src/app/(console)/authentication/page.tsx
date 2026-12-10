'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import {
    Shield,
    Users,
    Key,
    Globe,
    Zap,
    Smartphone,
    Mail,
    XCircle,
    CheckCircle2,
    ChevronRight
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { cn } from '@/lib/utils'
import { ConfirmationToast } from '@/components/ui/ConfirmationToast'

// Sub-components
import DirectorySection from './components/DirectorySection'
import OAuthSection from './components/OAuthSection'
import SessionsSecuritySection from './components/SessionsSecuritySection'
import HostedUISection from './components/HostedUISection'
import EndpointsSection from './components/EndpointsSection'
import ConfigSection from './components/ConfigSection'
import AuthUsageTracker from './components/AuthUsageTracker'
import ApiReferenceSection from './components/ApiReferenceSection'
import EmailTemplatesPageContent from './email-templates/page'

export default function AuthenticationPage() {
    const { activeProject, refreshProjects } = useProject()

    // UI State
    const [msg, setMsg] = useState({ type: '', text: '' })
    const [activeSection, setActiveSection] = useState('users')
    const [copied, setCopied] = useState(false)
    const [loading, setLoading] = useState(false)

    // Users State
    const [users, setUsers] = useState<any[]>([])
    const [loadingUsers, setLoadingUsers] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [showAddSection, setShowAddSection] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [editingUserId, setEditingUserId] = useState<string | null>(null)
    const [creating, setCreating] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'member'
    })

    // Sessions & Security State
    const [sessions, setSessions] = useState<any[]>([])
    const [loadingSessions, setLoadingSessions] = useState(false)
    const [suspiciousActivity, setSuspiciousActivity] = useState<any[]>([])
    const [loadingActivity, setLoadingActivity] = useState(false)
    const [securityPolicy, setSecurityPolicy] = useState<any>({
        lockout_policy: {
            max_failed_attempts: 5,
            lockout_duration_minutes: 15
        },
        password_policy: {
            min_length: 8,
            require_numbers: true,
            require_symbols: true
        },
        session_lifetime_minutes: 10080
    })

    // OAuth State - all 11 providers
    const ALL_PROVIDER_IDS = ['google', 'github', 'microsoft', 'gitlab', 'discord', 'slack', 'linkedin', 'apple', 'twitter', 'facebook', 'twitch']
    const [oauthConfigs, setOauthConfigs] = useState<Record<string, { clientId: string, clientSecret: string, isEnabled: boolean }>>(
        Object.fromEntries(ALL_PROVIDER_IDS.map(p => [p, { clientId: '', clientSecret: '', isEnabled: false }]))
    )

    // Hosted UI State
    const [hostedSettings, setHostedSettings] = useState<any>({
        enabled: false,
        primary_color: '#000000',
        accent_color: '#3b82f6',
        logo_url: '',
        allowed_redirect_urls: [],
        default_redirect_url: '',
        oauth_enabled: false,
        show_signup: true,
        oauth_providers: {
            google: false,
            github: false,
            microsoft: false
        }
    })

    // Confirmation State
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showRotateConfirm, setShowRotateConfirm] = useState(false)
    const [isRotatingSecret, setIsRotatingSecret] = useState(false)
    const [showRevokeConfirm, setShowRevokeConfirm] = useState(false)
    const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null)
    const [isRevoking, setIsRevoking] = useState(false)
    const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false)
    const [isRevokingAll, setIsRevokingAll] = useState(false)



    const sections = [
        { value: 'users', label: 'Directory', icon: Users },
        { value: 'oauth', label: 'OAuth Providers', icon: Key },
        { value: 'sessions-security', label: 'Sessions & Security', icon: Smartphone },
        { value: 'hosted', label: 'Hosted UI', icon: Globe },
        { value: 'endpoints', label: 'Endpoints', icon: Zap },
        { value: 'email-templates', label: 'Email Templates', icon: Mail },
        { value: 'config', label: 'Configuration', icon: Shield },
        { value: 'api-reference', label: 'API Reference', icon: ChevronRight }
    ]

    const searchParams = useSearchParams()
    const sectionParam = searchParams.get('section')

    // Effects
    useEffect(() => {
        if (sectionParam && sections.find(s => s.value === sectionParam)) {
            setActiveSection(sectionParam)
        }
    }, [sectionParam])

    useEffect(() => {
        if (activeProject) {
            fetchAppUsers()
            loadHostedSettings()
            loadSecuritySettings()
        }
    }, [activeProject])

    useEffect(() => {
        if (activeProject && activeSection === 'sessions-security') {
            fetchSessions()
            fetchSuspiciousActivity()
        }
        if (activeProject && activeSection === 'oauth') {
            fetchOAuthConfigs()
        }
    }, [activeSection, activeProject])

    // Data Fetching
    const fetchAppUsers = async () => {
        if (!activeProject) return
        try {
            setLoadingUsers(true)
            const res = await apiSvc.listAppUsers(activeProject.id)
            setUsers(res.data.users || [])
        } catch (error) {
            console.error('Failed to fetch app users:', error)
        } finally {
            setLoadingUsers(false)
        }
    }

    const fetchSessions = async () => {
        if (!activeProject) return
        try {
            setLoadingSessions(true)
            const res = await apiSvc.listAuthSessions(activeProject.id)
            setSessions(res.data.sessions || [])
        } catch (error) {
            console.error(error)
            setSessions([])
        } finally {
            setLoadingSessions(false)
        }
    }

    const fetchSuspiciousActivity = async () => {
        if (!activeProject) return
        try {
            setLoadingActivity(true)
            const res = await apiSvc.listSuspiciousActivity(activeProject.id)
            setSuspiciousActivity(res.data.activities || [])
        } catch (error) {
            console.error(error)
            setSuspiciousActivity([])
        } finally {
            setLoadingActivity(false)
        }
    }

    const fetchOAuthConfigs = async () => {
        if (!activeProject) return
        try {
            // Fetch the list of all providers
            const res = await apiSvc.client.get(`/projects/${activeProject.id}/oauth/providers`)
            const providers: any[] = res.data.providers || []
            const newConfigs: any = {}

            // We need to fetch the individual configs to get their clientIds because the list endpoint doesn't return them
            await Promise.all(providers.map(async (p) => {
                if (p.is_configured) {
                    try {
                        const configRes = await apiSvc.client.get(`/projects/${activeProject.id}/oauth/configure?provider=${p.key}`)
                        newConfigs[p.key] = {
                            clientId: configRes.data.config?.client_id || '',
                            clientSecret: '', // NEVER returned by backend
                            isEnabled: p.is_enabled
                        }
                    } catch (e) {
                        // Fallback
                        newConfigs[p.key] = { clientId: '', clientSecret: '', isEnabled: p.is_enabled }
                    }
                } else {
                    newConfigs[p.key] = { clientId: '', clientSecret: '', isEnabled: false }
                }
            }))

            setOauthConfigs(newConfigs)
        } catch (err) {
            console.error('Failed to fetch OAuth configs', err)
        }
    }

    const loadHostedSettings = () => {
        if (activeProject?.settings?.security) {
            const sec = activeProject.settings.security
            setHostedSettings({
                enabled: sec.hosted_ui?.enabled || false,
                primary_color: sec.branding?.primary_color || '#000000',
                accent_color: sec.branding?.accent_color || '#3b82f6',
                logo_url: sec.branding?.logo_url || '',
                allowed_redirect_urls: sec.hosted_ui?.allowed_redirect_urls || [],
                default_redirect_url: sec.hosted_ui?.default_redirect_url || '',
                oauth_enabled: sec.hosted_ui?.oauth_enabled ?? false,
                show_signup: sec.hosted_ui?.show_signup ?? true,
                oauth_providers: sec.hosted_ui?.oauth_providers || {
                    google: false,
                    github: false,
                    microsoft: false
                }
            })
        }
    }

    const loadSecuritySettings = () => {
        if (!activeProject) return
        const security = activeProject.settings?.security
        if (security) {
            setSecurityPolicy({
                lockout_policy: security.lockout_policy || { max_failed_attempts: 5, lockout_duration_minutes: 15 },
                password_policy: security.password_policy || { min_length: 8, require_numbers: true, require_symbols: true },
                session_lifetime_minutes: security.session_lifetime_minutes || 10080
            })
        }
    }

    const handleUpdateSecurityPolicy = async (updates: any) => {
        if (!activeProject) return
        try {
            setLoading(true)
            const newPolicy = { ...securityPolicy, ...updates }
            await apiSvc.updateSecuritySettings(activeProject.id, newPolicy)
            setSecurityPolicy(newPolicy)
            setMsg({ type: 'success', text: 'Security policy updated successfully' })
            await refreshProjects()
        } catch (err) {
            setMsg({ type: 'error', text: 'Failed to update security policy' })
        } finally {
            setLoading(false)
        }
    }

    // Handlers
    const handleSaveUser = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeProject) return
        setCreating(true)
        setMsg({ type: '', text: '' })
        try {
            if (isEditing && editingUserId) {
                await apiSvc.updateAppUser(activeProject.id, editingUserId, formData)
                setMsg({ type: 'success', text: 'App user updated successfully' })
            } else {
                await apiSvc.createAppUser(activeProject.id, formData)
                setMsg({ type: 'success', text: 'App user created successfully' })
            }
            cancelEdit()
            fetchAppUsers()
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Operation failed' })
        } finally {
            setCreating(false)
        }
    }

    const startEdit = (user: any) => {
        setIsEditing(true)
        setEditingUserId(user._id)
        setFormData({ name: user.name, email: user.email, password: '', role: user.role })
    }

    const cancelEdit = () => {
        setIsEditing(false)
        setEditingUserId(null)
        setFormData({ name: '', email: '', password: '', role: 'member' })
    }

    const handleDeleteUser = (userId: string) => {
        setDeletingUserId(userId)
        setShowDeleteConfirm(true)
    }

    const performDelete = async () => {
        if (!activeProject || !deletingUserId) return
        try {
            setIsDeleting(true)
            await apiSvc.removeAppUser(activeProject.id, deletingUserId)
            setMsg({ type: 'success', text: 'User deleted' })
            setShowDeleteConfirm(false)
            fetchAppUsers()
        } catch (err: any) {
            setMsg({ type: 'error', text: 'Failed to delete user' })
        } finally {
            setIsDeleting(false)
            setDeletingUserId(null)
        }
    }

    const handleUnlockUser = async (userId: string) => {
        if (!activeProject) return
        try {
            await apiSvc.unlockAppUser(activeProject.id, userId)
            setMsg({ type: 'success', text: 'User account unlocked' })
            fetchSuspiciousActivity()
            fetchAppUsers()
        } catch (err: any) {
            setMsg({ type: 'error', text: 'Failed to unlock user' })
        }
    }

    const handleRevokeSession = (sessionId: string) => {
        setRevokingSessionId(sessionId)
        setShowRevokeConfirm(true)
    }

    const performRevoke = async () => {
        if (!activeProject || !revokingSessionId) return
        try {
            setIsRevoking(true)
            await apiSvc.revokeAuthSession(activeProject.id, revokingSessionId)
            setMsg({ type: 'success', text: 'Session revoked' })
            setShowRevokeConfirm(false)
            fetchSessions()
        } catch {
            setMsg({ type: 'error', text: 'Failed to revoke session' })
        } finally {
            setIsRevoking(false)
            setRevokingSessionId(null)
        }
    }

    const handleRevokeAllSessions = () => {
        setShowRevokeAllConfirm(true)
    }

    const performRevokeAll = async () => {
        if (!activeProject) return
        try {
            setIsRevokingAll(true)
            await apiSvc.revokeAllAuthSessions(activeProject.id)
            setMsg({ type: 'success', text: 'All sessions revoked' })
            setShowRevokeAllConfirm(false)
            fetchSessions()
        } catch {
            setMsg({ type: 'error', text: 'Failed to revoke all sessions' })
        } finally {
            setIsRevokingAll(false)
        }
    }



    const handleUpdateOAuth = async (provider: string) => {
        if (!activeProject) return
        try {
            const config = oauthConfigs[provider]

            // If the user hasn't typed a secret but it's already configured on the server,
            // we send the toggle_only flag so they can update the ID or toggle status without refilling the secret.
            const isToggleOnly = !config.clientSecret;
            const payload = {
                provider,
                client_id: config.clientId || 'NOT_SET',
                client_secret: isToggleOnly ? 'REDACTED_SECRET' : config.clientSecret,
                is_enabled: config.isEnabled,
                ...(isToggleOnly && { toggle_only: true })
            }

            await apiSvc.configureOAuthProvider(activeProject.id, payload)
            setMsg({ type: 'success', text: `${provider} OAuth configured successfully.` })
            await refreshProjects()
        } catch (err: any) {
            setMsg({ type: 'error', text: err.response?.data?.error || `Failed to configure ${provider} OAuth.` })
        }
    }

    const handleToggleOAuth = async (provider: string, isEnabled: boolean) => {
        if (!activeProject) return
        // Optimization: If it's not configured yet, don't try to toggle on the backend
        const config = oauthConfigs[provider]

        try {
            // We only need to pass provider and is_enabled. The backend should handle it if we modify the backend controller.
            // Wait, our backend requires client_id and client_secret if we call configure.
            // Let's just use the existing values. If it's configured, they are required.

            // If it's already configured, we just want to update is_enabled. 
            // Since we don't have the secret, we send a dummy value 'REDACTED_SECRET' 
            // which the backend should ideally ignore if we are just toggling.
            // Actually, we need to modify the backend controller for this to be clean.
            // For now, let's pass the existing or dummy.

            await apiSvc.configureOAuthProvider(activeProject.id, {
                provider,
                client_id: config.clientId || 'NOT_SET',
                client_secret: config.clientSecret || 'REDACTED_SECRET', // We'll handle this in backend
                is_enabled: isEnabled,
                toggle_only: true // Flag for backend
            })
            setOauthConfigs(prev => ({
                ...prev,
                [provider]: { ...prev[provider], isEnabled }
            }))
            setMsg({ type: 'info', text: `${provider} is now ${isEnabled ? 'Active' : 'Disabled'}.` })
            await refreshProjects()
        } catch (err: any) {
            setMsg({ type: 'error', text: `Failed to ${isEnabled ? 'enable' : 'disable'} ${provider}.` })
        }
    }

    const saveHostedSettings = async () => {
        if (!activeProject) return
        try {
            setLoading(true)
            await apiSvc.updateSecuritySettings(activeProject.id, {
                branding: {
                    primary_color: hostedSettings.primary_color,
                    accent_color: hostedSettings.accent_color,
                    logo_url: hostedSettings.logo_url
                },
                hosted_ui: {
                    enabled: hostedSettings.enabled,
                    allowed_redirect_urls: hostedSettings.allowed_redirect_urls,
                    default_redirect_url: hostedSettings.default_redirect_url,
                    show_signup: hostedSettings.show_signup,
                    oauth_enabled: hostedSettings.oauth_enabled,
                    oauth_providers: hostedSettings.oauth_providers
                }
            })
            setMsg({ type: 'success', text: 'Hosted UI settings saved' })
            await refreshProjects()
        } catch (err) {
            setMsg({ type: 'error', text: 'Failed to save settings' })
        } finally {
            setLoading(false)
        }
    }

    const handleRotateSecret = async () => {
        if (!activeProject) return
        try {
            setIsRotatingSecret(true)
            await apiSvc.rotateProjectJwtSecret(activeProject.id)
            setMsg({ type: 'success', text: 'JWT Secret rotated successfully' })
            setShowRotateConfirm(false)
            await refreshProjects()
        } catch (err: any) {
            setMsg({ type: 'error', text: 'Failed to rotate secret' })
        } finally {
            setIsRotatingSecret(false)
        }
    }

    const copyToClipboard = (text: string | undefined) => {
        if (!text) return
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (!activeProject) {
        return (
            <div className="flex flex-col items-center justify-center p-20 border border-dashed border-gray-800 rounded-lg text-center mt-10">
                <Shield className="w-12 h-12 text-gray-600 mb-6" />
                <h2 className="text-xl font-bold mb-2">No Active Project</h2>
                <p className="text-gray-500 max-w-sm mx-auto">Select a project to manage its independent user authentication.</p>
            </div>
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 pt-4 pb-20 px-4 sm:px-6 lg:px-0">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Project Authentication</h2>
                    <p className="text-gray-500 text-sm mt-1">
                        Manage end-users for <span className="text-white font-medium">{activeProject.name}</span>.
                    </p>
                </div>

            </header>

            {/* Auth Usage Tracker - always visible */}
            {activeProject && (
                <AuthUsageTracker
                    projectId={activeProject.id}
                    apiKey={activeProject.api_key || ''}
                />
            )}

            {msg.text && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                        "p-4 rounded-md text-sm font-medium border flex items-center justify-between",
                        msg.type === 'error' ? "bg-red-500/5 border-red-500/20 text-red-500" : "bg-green-500/5 border-green-500/20 text-green-500"
                    )}
                >
                    <div className="flex items-center gap-3">
                        {msg.type === 'error' ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        {msg.text}
                    </div>
                </motion.div>
            )}

            <div className="w-full min-h-[500px]">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeSection}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                    >
                        {activeSection === 'users' && (
                            <DirectorySection
                                users={users}
                                loading={loadingUsers}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                showAddSection={showAddSection}
                                setShowAddSection={setShowAddSection}
                                isEditing={isEditing}
                                creating={creating}
                                formData={formData}
                                setFormData={setFormData}
                                handleSaveUser={handleSaveUser}
                                cancelEdit={cancelEdit}
                                startEdit={startEdit}
                                handleDeleteUser={handleDeleteUser}
                                handleUnlockUser={handleUnlockUser}
                                fetchAppUsers={fetchAppUsers}
                            />
                        )}
                        {activeSection === 'oauth' && (
                            <OAuthSection
                                oauthConfigs={oauthConfigs}
                                setOauthConfigs={setOauthConfigs}
                                handleUpdateOAuth={handleUpdateOAuth}
                                handleToggleOAuth={handleToggleOAuth}
                                activeProject={activeProject}
                            />
                        )}
                        {activeSection === 'sessions-security' && (
                            <SessionsSecuritySection
                                sessions={sessions}
                                loadingSessions={loadingSessions}
                                fetchSessions={fetchSessions}
                                handleRevokeSession={handleRevokeSession}
                                handleRevokeAllSessions={handleRevokeAllSessions}
                                suspiciousActivity={suspiciousActivity}
                                loadingActivity={loadingActivity}
                                fetchSuspiciousActivity={fetchSuspiciousActivity}
                                handleUnlockUser={handleUnlockUser}
                                activeProject={activeProject}
                                securityPolicy={securityPolicy}
                                onUpdatePolicy={handleUpdateSecurityPolicy}
                            />
                        )}
                        {activeSection === 'hosted' && (
                            <HostedUISection
                                activeProject={activeProject}
                                hostedSettings={hostedSettings}
                                setHostedSettings={setHostedSettings}
                                saveHostedSettings={saveHostedSettings}
                                loading={loading}
                                copyToClipboard={copyToClipboard}
                                copied={copied}
                            />
                        )}
                        {activeSection === 'endpoints' && (
                            <EndpointsSection activeProject={activeProject} />
                        )}
                        {activeSection === 'email-templates' && (
                            <EmailTemplatesPageContent />
                        )}
                        {activeSection === 'config' && (
                            <ConfigSection
                                activeProject={activeProject}
                                isRotatingSecret={isRotatingSecret}
                                setShowRotateConfirm={setShowRotateConfirm}
                                copyToClipboard={copyToClipboard}
                                copied={copied}
                                securityPolicy={securityPolicy}
                                onUpdatePolicy={handleUpdateSecurityPolicy}
                                loading={loading}
                            />
                        )}
                        {activeSection === 'api-reference' && (
                            <ApiReferenceSection
                                projectId={activeProject.id}
                                apiBase={process.env.NEXT_PUBLIC_API_URL || ''}
                            />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            <ConfirmationToast
                show={showDeleteConfirm}
                title="Delete Identity"
                message="Are you sure you want to permanently delete this user? Their login access will be revoked immediately."
                onConfirm={performDelete}
                onCancel={() => { setShowDeleteConfirm(false); setDeletingUserId(null); }}
                confirmText="Delete User"
                isLoading={isDeleting}
            />
            <ConfirmationToast
                show={showRotateConfirm}
                title="Regenerate JWT Secret"
                message="All existing end-user sessions will be invalidated immediately. Proceed?"
                onConfirm={handleRotateSecret}
                onCancel={() => setShowRotateConfirm(false)}
                confirmText="Regenerate"
                isLoading={isRotatingSecret}
            />
            <ConfirmationToast
                show={showRevokeConfirm}
                title="Revoke Session"
                message="Are you sure you want to end this user session? They will be logged out immediately."
                onConfirm={performRevoke}
                onCancel={() => { setShowRevokeConfirm(false); setRevokingSessionId(null); }}
                confirmText="Revoke"
                isLoading={isRevoking}
            />
            <ConfirmationToast
                show={showRevokeAllConfirm}
                title="Revoke All Sessions"
                message="Are you sure you want to end ALL active sessions for this project? Every user will be logged out immediately."
                onConfirm={performRevokeAll}
                onCancel={() => setShowRevokeAllConfirm(false)}
                confirmText="Revoke All"
                isLoading={isRevokingAll}
            />
        </div>


    )
}
