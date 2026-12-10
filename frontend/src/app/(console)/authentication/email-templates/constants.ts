/**
 * Email Template Variables Configuration
 * Defines available variables for each template type
 */

export type EmailTemplateType = 'verification' | 'password_reset' | 'magic_link' | 'role_change' | 'project_invitation' | 'signup_confirmation' | 'login_notification' | 'two_factor_auth'

export const TEMPLATE_TYPES: Record<EmailTemplateType, { label: string; description: string; defaultSubject: string }> = {
  verification: {
    label: 'Email Verification',
    description: 'Sent when users sign up to verify their email address',
    defaultSubject: 'Verify your email'
  },
  password_reset: {
    label: 'Password Reset',
    description: 'Sent when users request to reset their password',
    defaultSubject: 'Reset your password'
  },
  magic_link: {
    label: 'Magic Link',
    description: 'Passwordless sign-in link for users',
    defaultSubject: 'Your login link'
  },
  role_change: {
    label: 'Role Change',
    description: 'Notification when a user\'s role is updated in a project',
    defaultSubject: 'Role updated'
  },
  project_invitation: {
    label: 'Project Invitation',
    description: 'Invitation to join a project',
    defaultSubject: 'You are invited'
  },
  signup_confirmation: {
    label: 'Signup Confirmation',
    description: 'Welcome email after successful signup',
    defaultSubject: 'Welcome to {{project_name}}'
  },
  login_notification: {
    label: 'Login Notification',
    description: 'Security alert when a new login is detected',
    defaultSubject: 'New sign-in to your account'
  },
  two_factor_auth: {
    label: 'Two-Factor Auth',
    description: '2FA code sent for login verification',
    defaultSubject: 'Your authentication code: {{2fa_code}}'
  }
}

export const TEMPLATE_VARIABLES: Record<EmailTemplateType, {
  available: string[];
  examples: Record<string, string>;
}> = {
  verification: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{verification_link}}',
      '{{token_expiry}}',
      '{{project_name}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      verification_link: 'https://app.example.com/verify?token=abc123',
      token_expiry: '24 hours',
      project_name: 'My Project',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  password_reset: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{reset_password_link}}',
      '{{token_expiry}}',
      '{{project_name}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      reset_password_link: 'https://app.example.com/reset-password?token=abc123',
      token_expiry: '1 hour',
      project_name: 'My Project',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  magic_link: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{magic_link}}',
      '{{token_expiry}}',
      '{{project_name}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      magic_link: 'https://app.example.com/magic-link?token=abc123',
      token_expiry: '15 minutes',
      project_name: 'My Project',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  role_change: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{project_name}}',
      '{{old_role}}',
      '{{new_role}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      project_name: 'My Project',
      old_role: 'Member',
      new_role: 'Admin',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  project_invitation: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{project_name}}',
      '{{inviter_name}}',
      '{{invite_link}}',
      '{{invite_expires}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      project_name: 'My Project',
      inviter_name: 'Jane Smith',
      invite_link: 'https://app.example.com/invite?token=abc123',
      invite_expires: '7 days',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  signup_confirmation: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{project_name}}',
      '{{signup_link}}',
      '{{welcome_message}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      project_name: 'My Project',
      signup_link: 'https://app.example.com',
      welcome_message: 'Welcome! Get started by exploring your dashboard.',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  login_notification: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{project_name}}',
      '{{device_name}}',
      '{{location}}',
      '{{ip_address}}',
      '{{time}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      project_name: 'My Project',
      device_name: 'Mac OS, Safari',
      location: 'New York, USA',
      ip_address: '192.168.1.1',
      time: 'Oct 23, 2026, 12:45 PM',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#000000',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  },
  two_factor_auth: {
    available: [
      '{{user_name}}',
      '{{user_email}}',
      '{{project_name}}',
      '{{2fa_code}}',
      '{{token_expiry}}',
      '{{logo_url}}',
      '{{brand_color}}',
      '{{company_name}}',
      '{{support_email}}',
      '{{current_year}}'
    ],
    examples: {
      user_name: 'John Doe',
      user_email: 'john@example.com',
      project_name: 'My Project',
      '2fa_code': '482015',
      token_expiry: '10 minutes',
      logo_url: 'https://example.com/logo.png',
      brand_color: '#3b82f6',
      company_name: 'Acme Inc',
      support_email: 'support@example.com',
      current_year: new Date().getFullYear().toString()
    }
  }
}

// DEFAULT_EMAIL_TEMPLATES were moved to backend (defaultEmailTemplates.ts) 
// and are now fetched via the API to ensure a single source of truth.
