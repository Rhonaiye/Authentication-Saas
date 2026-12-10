import { z } from 'zod'

export const loginSchema = z.object({
    body: z.object({
        email: z.string().email(),
        password: z.string().min(1),
        otp: z.string().optional(),
        backup_code: z.string().optional()
    })
})

export const registerSchema = z.object({
    body: z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(8),
        phone: z.string().optional()
    })
})

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.string().email()
    })
})

export const resetPasswordSchema = z.object({
    body: z.object({
        token: z.string().min(10),
        newPassword: z.string().min(8)
    })
})

export const magicLinkRequestSchema = z.object({
    body: z.object({
        email: z.string().email()
    })
})

export const magicLinkVerifySchema = z.object({
    body: z.object({
        token: z.string().min(10)
    })
})

export const setup2FASchema = z.object({
    body: z.object({}).optional()
})

export const confirm2FASchema = z.object({
    body: z.object({
        token: z.string().min(6).max(6)
    })
})

export const disable2FASchema = z.object({
    body: z.object({
        password: z.string().min(1)
    })
})
