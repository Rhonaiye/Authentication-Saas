import axios from 'axios'

const API_BASE_URL = 'http://172.20.10.2:3000/api'

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('accessToken')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
    }
    return config
})

export const apiSvc = {
    // Platform User
    updateProfile: (data: any) => api.put('/users/profile', data),
    changePassword: (data: any) => api.post('/users/change-password', data),
    getLogs: () => api.get('/users/logs'),

    // Projects
    createProject: (data: any) => api.post('/projects', data),
    deleteProject: (id: string) => api.delete(`/projects/${id}`),
    updateProject: (id: string, data: any) => api.put(`/projects/${id}`, data),
    getProjectAnalytics: (id: string, range?: string) => api.get(`/projects/${id}/analytics`, { params: { range } }),
    getGlobalAnalytics: () => api.get('/projects/stats/global'),
    getApiRequestDetail: (id: string, logId: string) => api.get(`/projects/${id}/analytics/${logId}`),
    getProjectLogs: (id: string) => api.get(`/projects/${id}/logs`),
    getAuditLogDetail: (id: string, logId: string) => api.get(`/projects/${id}/logs/${logId}`),
    updateProjectSettings: (id: string, data: any) => api.put(`/projects/${id}`, data),
    rotateProjectApiKey: (id: string) => api.post(`/projects/${id}/api-key/rotate`),
    rotateProjectJwtSecret: (id: string) => api.post(`/projects/${id}/jwt-secret/rotate`),

    listProjectUsers: (projectId: string) => api.get(`/projects/${projectId}/members`),
    inviteProjectUser: (projectId: string, data: any) => api.post(`/projects/${projectId}/members`, data),
    removeProjectUser: (projectId: string, memberId: string) => api.delete(`/projects/${projectId}/members/${memberId}`),

    // Project App Users (End Users of the app)
    listAppUsers: (projectId: string) => api.get(`/projects/${projectId}/app-users`),
    createAppUser: (projectId: string, data: any) => api.post(`/projects/${projectId}/app-users`, data),
    updateAppUser: (projectId: string, userId: string, data: any) => api.put(`/projects/${projectId}/app-users/${userId}`, data),
    removeAppUser: (projectId: string, userId: string) => api.delete(`/projects/${projectId}/app-users/${userId}`),

    // Webhooks
    listWebhooks: (projectId: string) => api.get(`/projects/${projectId}/webhooks`),
    createWebhook: (projectId: string, data: any) => api.post(`/projects/${projectId}/webhooks`, data),
    updateWebhook: (projectId: string, webhookId: string, data: any) => api.put(`/projects/${projectId}/webhooks/${webhookId}`, data),
    deleteWebhook: (projectId: string, webhookId: string) => api.delete(`/projects/${projectId}/webhooks/${webhookId}`),

    // File Storage
    listFiles: (projectId: string) => api.get(`/projects/${projectId}/files`),
    uploadFile: (projectId: string, formData: FormData) => api.post(`/projects/${projectId}/files/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    deleteFile: (projectId: string, fileId: string) => api.delete(`/projects/${projectId}/files/${fileId}`),

    // API Keys
    listApiKeys: () => api.get('/api-keys'),
    createApiKey: (name: string) => api.post('/api-keys', { name }),
    deleteApiKey: (id: string) => api.delete(`/api-keys/${id}`),

    // Chat
    getChatMessages: (projectId: string, params: any) => api.get(`/projects/${projectId}/chat`, { params }),
    sendChatMessage: (projectId: string, data: any) => api.post(`/projects/${projectId}/chat`, data),

    // Billing
    getBillingPlans: () => api.get('/billing/plans'),
    getSubscription: () => api.get('/billing/subscription'),
    createCheckoutSession: (planId: string) => api.post('/billing/checkout', { planId }),

    // Resources
    listResources: (projectId: string) => api.get(`/projects/${projectId}/resource-definitions`),
    getResource: (projectId: string, defId: string) => api.get(`/projects/${projectId}/resource-definitions/${defId}`),
    createResource: (projectId: string, data: any) => api.post(`/projects/${projectId}/resource-definitions`, data),
    updateResource: (projectId: string, defId: string, data: any) => api.put(`/projects/${projectId}/resource-definitions/${defId}`, data),
    deleteResource: (projectId: string, defId: string) => api.delete(`/projects/${projectId}/resource-definitions/${defId}`),
    deployTemplate: (projectId: string, templateKey: string) => api.post(`/projects/${projectId}/resource-templates/${templateKey}`),

    // Resource Data (Dynamic)
    listResourceData: (projectId: string, resourceName: string, apiKey?: string, params?: {
        limit?: number
        offset?: number
        sort?: string
        fields?: string
        populate?: string
        search?: string
        filter?: Record<string, any>
        include_deleted?: boolean
    }) =>
        api.get(`/projects/${projectId}/resources/${resourceName}`, {
            headers: apiKey ? { 'x-api-key': apiKey } : {},
            params: params || {}
        }),
    createResourceData: (projectId: string, resourceName: string, data: any, apiKey?: string) =>
        api.post(`/projects/${projectId}/resources/${resourceName}`, data, {
            headers: apiKey ? { 'x-api-key': apiKey } : {}
        }),
    updateResourceData: (projectId: string, resourceName: string, id: string, data: any, apiKey?: string) =>
        api.put(`/projects/${projectId}/resources/${resourceName}/${id}`, data, {
            headers: apiKey ? { 'x-api-key': apiKey } : {}
        }),
    deleteResourceData: (projectId: string, resourceName: string, id: string, apiKey?: string) =>
        api.delete(`/projects/${projectId}/resources/${resourceName}/${id}`, {
            headers: apiKey ? { 'x-api-key': apiKey } : {}
        }),
    restoreResourceData: (projectId: string, resourceName: string, id: string, apiKey?: string) =>
        api.post(`/projects/${projectId}/resources/${resourceName}/${id}/restore`, {}, {
            headers: apiKey ? { 'x-api-key': apiKey } : {}
        }),

    // Webhook Delivery Logs
    getWebhookDeliveries: (projectId: string, webhookId: string, params?: { limit?: number; offset?: number }) =>
        api.get(`/projects/${projectId}/webhooks/${webhookId}/deliveries`, { params }),

    // Edge Functions
    listFunctions: (projectId: string) => api.get(`/projects/${projectId}/functions`),
    createFunction: (projectId: string, data: any) => api.post(`/projects/${projectId}/functions`, data),
    getFunction: (projectId: string, functionId: string) => api.get(`/projects/${projectId}/functions/${functionId}`),
    getFunctionCode: (projectId: string, functionId: string) => api.get(`/projects/${projectId}/functions/${functionId}/code`),
    updateFunction: (projectId: string, functionId: string, data: any) => api.put(`/projects/${projectId}/functions/${functionId}`, data),
    deleteFunction: (projectId: string, functionId: string) => api.delete(`/projects/${projectId}/functions/${functionId}`),

    // Edge Function Secrets
    listFunctionSecrets: (projectId: string) => api.get(`/projects/${projectId}/function-secrets`),
    createFunctionSecret: (projectId: string, data: any) => api.post(`/projects/${projectId}/function-secrets`, data),
    updateFunctionSecret: (projectId: string, secretName: string, data: any) => api.put(`/projects/${projectId}/function-secrets/${secretName}`, data),
    deleteFunctionSecret: (projectId: string, secretName: string) => api.delete(`/projects/${projectId}/function-secrets/${secretName}`),
    getFunctionSecretUsage: (projectId: string, secretName: string) => api.get(`/projects/${projectId}/function-secrets/${secretName}/usage`),

    // Edge Function Execution & Monitoring
    testFunction: (projectId: string, functionId: string, data: any) => api.post(`/projects/${projectId}/functions/${functionId}/test`, data),
    getFunctionMetrics: (projectId: string, functionId: string) => api.get(`/projects/${projectId}/functions/${functionId}/metrics`),
    getFunctionLogs: (projectId: string, functionId: string, params?: any) => api.get(`/projects/${projectId}/functions/${functionId}/logs`, { params }),
    getInvocationLog: (projectId: string, requestId: string) => api.get(`/projects/${projectId}/invocations/${requestId}`),

    // ─── Premium Auth: Session Management ───
    listAuthSessions: (projectId: string) => api.get(`/projects/${projectId}/auth/sessions`),
    revokeAuthSession: (projectId: string, sessionId: string) => api.delete(`/projects/${projectId}/auth/sessions/${sessionId}`),
    revokeAllAuthSessions: (projectId: string) => api.delete(`/projects/${projectId}/auth/sessions`),
    trustAuthSession: (projectId: string, sessionId: string) => api.post(`/projects/${projectId}/auth/sessions/${sessionId}/trust`),

    // ─── Premium Auth: Suspicious Activity ───
    listSuspiciousActivity: (projectId: string, params?: { page?: number; limit?: number }) =>
        api.get(`/projects/${projectId}/auth/suspicious-activity`, { params }),

    // ─── Premium Auth: Security Settings ───
    updateSecuritySettings: (projectId: string, settings: any) =>
        api.put(`/projects/${projectId}`, { settings: { security: settings } }),

    // ─── Premium Auth: OAuth ───
    configureOAuthProvider: (projectId: string, data: any) =>
        api.post(`/projects/${projectId}/oauth/configure`, data),

    // ─── Premium Auth: Hosted UI ───
    getHostedConfig: (projectId: string) => api.get(`/projects/${projectId}/auth/hosted/config`),
    updateHostedConfig: (projectId: string, data: any) =>
        api.put(`/projects/${projectId}`, { settings: { security: { hosted_ui: data } } }),

    // ─── Premium Auth: User Management ───
    unlockAppUser: (projectId: string, userId: string) => api.post(`/projects/${projectId}/auth/users/${userId}/unlock`),

    // ─── Email Templates ───
    listEmailTemplates: (projectId: string, params?: { type?: string; customOnly?: boolean }) =>
        api.get(`/projects/${projectId}/email-templates`, { params }),
    getEmailTemplate: (projectId: string, type: string) =>
        api.get(`/projects/${projectId}/email-templates/${type}`),
    updateEmailTemplate: (projectId: string, type: string, data: any) =>
        api.put(`/projects/${projectId}/email-templates/${type}`, data),
    resetEmailTemplate: (projectId: string, type: string) =>
        api.post(`/projects/${projectId}/email-templates/${type}/reset`),
    previewEmailTemplate: (projectId: string, type: string, data: any) =>
        api.post(`/projects/${projectId}/email-templates/${type}/preview`, data),

    // Expose raw client for advanced usage
    client: api,
}

export default api
