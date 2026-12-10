
/**
 * Dynamic permission check logic.
 * Handles wildcards: 
 *   '*' or 'all' matches everything.
 *   'resource.*' matches any action on that resource.
 *   '*.action' matches that action on any resource.
 * 
 * Supports both dot and colon separators (normalized to dots).
 */
export const hasPermission = (perms: string[], target: string): boolean => {
    if (!perms || !Array.isArray(perms)) return false

    const normTarget = target.replace(/:/g, '.')

    return perms.some(p => {
        if (typeof p !== 'string') return false
        if (p === '*' || p === 'all') return true

        const normP = p.replace(/:/g, '.')

        // Full resource wildcard (e.g. functions.*)
        if (normP.endsWith('.*')) {
            const resource = normP.slice(0, -2)
            // Match 'resource.action' OR exactly 'resource'
            return normTarget.startsWith(resource + '.') || normTarget === resource
        }

        // Action wildcard (e.g. *.read)
        if (normP.startsWith('*.')) {
            const action = normP.slice(2)
            return normTarget.endsWith('.' + action)
        }

        return normP === normTarget
    })
}

/**
 * Fallback permissions for core roles when no custom role is defined in project DB.
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
    admin: ['*'],
    editor: ['*.create', '*.update', '*.read', '*.execute', 'functions.*', 'settings.*', 'resources.*'],
    viewer: ['*.read', 'functions.read', 'settings.read', 'resources.read'],
    member: ['*.read', '*.create']
}
