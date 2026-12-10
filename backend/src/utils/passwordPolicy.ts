/**
 * Password Policy Enforcement
 * Validates passwords against project-level security settings
 */

export interface PasswordPolicy {
    min_length?: number
    require_numbers?: boolean
    require_symbols?: boolean
    require_uppercase?: boolean
}

export interface PasswordValidationResult {
    valid: boolean
    errors: string[]
}

const DEFAULT_POLICY: PasswordPolicy = {
    min_length: 8,
    require_numbers: true,
    require_symbols: true,
    require_uppercase: false
}

export const validatePassword = (
    password: string,
    policy?: PasswordPolicy
): PasswordValidationResult => {
    const p = { ...DEFAULT_POLICY, ...policy }
    const errors: string[] = []

    if (password.length < (p.min_length || 8)) {
        errors.push(`Password must be at least ${p.min_length || 8} characters long`)
    }

    if (p.require_numbers && !/\d/.test(password)) {
        errors.push('Password must contain at least one number')
    }

    if (p.require_symbols && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
        errors.push('Password must contain at least one special character')
    }

    if (p.require_uppercase && !/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter')
    }

    return {
        valid: errors.length === 0,
        errors
    }
}

/**
 * Check password strength score (0-4)
 * 0 = very weak, 1 = weak, 2 = fair, 3 = strong, 4 = very strong
 */
export const getPasswordStrength = (password: string): { score: number; label: string } => {
    let score = 0
    if (password.length >= 8) score++
    if (password.length >= 12) score++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^a-zA-Z0-9]/.test(password)) score++

    const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong']
    return {
        score: Math.min(score, 4),
        label: labels[Math.min(score, 4)]
    }
}
