import { Resend } from 'resend'

const getResendClient = () => {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
        console.warn('RESEND_API_KEY not set. Email delivery will be skipped.')
        return null
    }
    return new Resend(apiKey)
}

export const sendEmail = async ({
    to,
    subject,
    html,
    from = 'CloudSpak <noreply@cloudspak.com>',
}: {
    to: string | string[]
    subject: string
    html: string
    from?: string
}) => {
    const resend = getResendClient()
    if (!resend) return { error: 'Resend client not configured' }

    try {
        const data = await resend.emails.send({
            from,
            to,
            subject,
            html,
        })
        return { data }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { error }
    }
}

/**
 * Predefined templates
 */
export const emailTemplates = {
    welcome: (name: string) => ({
        subject: 'Welcome to CloudSpak',
        html: `<h1>Welcome, ${name}!</h1><p>We're excited to have you on board. Start building your next big thing with CloudSpak.</p>`,
    }),
    passwordReset: (token: string) => ({
        subject: 'Reset Your Password',
        html: `<p>You requested a password reset. Click below to continue:</p><a href="https://cloudspak.com/reset-password?token=${token}">Reset Password</a>`,
    }),
}
