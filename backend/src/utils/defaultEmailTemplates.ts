/**
 * Default email templates with Handlebars syntax for customization
 * Each template includes:
 * - subjectTemplate: Subject line with optional variables
 * - htmlTemplate: HTML email body with Handlebars variables
 * - plainTextTemplate: Plain text version
 * - variables: Available variables and examples
 */

export interface DefaultEmailTemplate {
  subjectTemplate: string
  htmlTemplate: string
  plainTextTemplate: string
  variables: {
    available: string[]
    examples: Record<string, string>
  }
}

export const DEFAULT_EMAIL_TEMPLATES: Record<string, DefaultEmailTemplate> = {
  verification: {
    subjectTemplate: 'Verify your email address {{#if project_name}}on {{project_name}}{{/if}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .button { display: inline-block; padding: 7px 32px; background-color: {{brand_color}}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: all 0.2s ease; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
    .footer-links { margin-bottom: 16px; }
    .footer-link { color: {{brand_color}}; text-decoration: none; margin: 0 8px; }
    .expiry { font-size: 14px; color: #94a3b8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Verify your email</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, thank you for signing up{{#if project_name}} for {{project_name}}{{/if}}! Click the button below to verify your email address and get started.</p>
        <a href="{{verification_link}}" class="button">Verify Email</a>
        <p class="expiry">This link will expire in {{token_expiry}}.</p>
      </div>
      <div class="footer">
        <div class="footer-links">
          <p>&copy; {{current_year}} {{company_name}}</p>
          {{#if support_email}}<a href="mailto:{{support_email}}" class="footer-link">Support</a>{{/if}}
        </div>
        <p>If you didn't create an account, you can safely ignore this email.</p>
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

Thank you for signing up{{#if project_name}} for {{project_name}}{{/if}}! Please verify your email address to complete your registration.

Verify Email: {{verification_link}}

This verification link will expire in {{token_expiry}}.

If you did not create this account, please ignore this email.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{verification_link}}', '{{token_expiry}}', '{{project_name}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        verification_link: 'https://app.example.com/verify?token=abc123',
        token_expiry: '24 hours',
        project_name: 'My Project',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  password_reset: {
    subjectTemplate: 'Reset your password {{#if project_name}}on {{project_name}}{{/if}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .button { display: inline-block; padding: 7px 32px; background-color: {{brand_color}}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: all 0.2s ease; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
    .warning { background-color: #fffbeb; border: 1px solid #fde68a; color: #92400e; padding: 16px; border-radius: 8px; font-size: 14px; margin-top: 32px; }
    .expiry { font-size: 14px; color: #94a3b8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Password Reset</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, we received a request to reset your password. Click the button below to set a new one.</p>
        <a href="{{reset_password_link}}" class="button">Reset Password</a>
        <p class="expiry">This link will expire in {{token_expiry}}.</p>
        <div class="warning">
          If you didn't request this, you can safely ignore this email. Your password will remain unchanged.
        </div>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

We received a request to reset the password for your account. Click the link below to set a new password:

Reset Password: {{reset_password_link}}

This reset link will expire in {{token_expiry}}.

SECURITY NOTE: If you did not request this password reset, please ignore this email. Your password will remain unchanged.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{reset_password_link}}', '{{token_expiry}}', '{{project_name}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        reset_password_link: 'https://app.example.com/reset-password?token=abc123',
        token_expiry: '1 hour',
        project_name: 'My Project',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  magic_link: {
    subjectTemplate: 'Your sign-in link {{#if project_name}}for {{project_name}}{{/if}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Sign-In Link</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .button { display: inline-block; padding: 7px 32px; background-color: {{brand_color}}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: all 0.2s ease; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
    .expiry { font-size: 14px; color: #94a3b8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Secure Sign-In</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, use the button below to sign in to your account. This link is secure and unique to you.</p>
        <a href="{{magic_link}}" class="button">Sign In</a>
        <p class="expiry">This link will expire in {{token_expiry}}.</p>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

Click the link below to sign in to your account with a magic link:

Sign In: {{magic_link}}

This link will expire in {{token_expiry}}.

If you did not request this sign-in link, you can safely ignore this email.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{magic_link}}', '{{token_expiry}}', '{{project_name}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        magic_link: 'https://app.example.com/magic-link?token=abc123',
        token_expiry: '15 minutes',
        project_name: 'My Project',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  role_change: {
    subjectTemplate: 'Your role changed in {{project_name}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Role Updated</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .change-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-top: 24px; }
    .role-text { font-size: 14px; color: #64748b; margin: 4px 0; }
    .role-value { font-weight: 600; color: #0f172a; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Role Update</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, your access level in <strong>{{project_name}}</strong> has been updated.</p>
        <div class="change-box">
          <p class="role-text">Previous: <span class="role-value">{{old_role}}</span></p>
          <p class="role-text">New: <span class="role-value" style="color: {{brand_color}};">{{new_role}}</span></p>
        </div>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

Your role in the project {{project_name}} has been updated.

Previous Role: {{old_role}}
New Role: {{new_role}}

If you have any questions about this change, please contact your project administrator.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{project_name}}', '{{old_role}}', '{{new_role}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        project_name: 'My Project',
        old_role: 'Member',
        new_role: 'Admin',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  project_invitation: {
    subjectTemplate: 'You\'ve been invited to {{project_name}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Project Invitation</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .button { display: inline-block; padding: 7px 32px; background-color: {{brand_color}}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: all 0.2s ease; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
    .expiry { font-size: 14px; color: #94a3b8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Join the project</h1>
      </div>
      <div class="content">
        <p class="text"><strong>{{inviter_name}}</strong> has invited you to collaborate on <strong>{{project_name}}</strong>.</p>
        <a href="{{invite_link}}" class="button">Accept Invitation</a>
        <p class="expiry">This invitation will expire in {{invite_expires}}.</p>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

{{inviter_name}} has invited you to join the project {{project_name}}.

Accept Invitation: {{invite_link}}

This invitation will expire in {{invite_expires}}.

If you did not expect this invitation or have questions, please contact the project administrator.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{project_name}}', '{{inviter_name}}', '{{invite_link}}', '{{invite_expires}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        project_name: 'My Project',
        inviter_name: 'Jane Smith',
        invite_link: 'https://app.example.com/invite?token=abc123',
        invite_expires: '7 days',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  signup_confirmation: {
    subjectTemplate: 'Welcome to {{project_name}}!',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome!</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .button { display: inline-block; padding: 7px 32px; background-color: {{brand_color}}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: all 0.2s ease; }
    .welcome-card { background-color: #f8fafc; border-radius: 8px; padding: 24px; margin: 32px 0; text-align: left; border: 1px solid #e2e8f0; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Welcome {{user_name}}!</h1>
      </div>
      <div class="content">
        <p class="text">Your account is ready. We're excited to have you with us on <strong>{{project_name}}</strong>.</p>
        <a href="{{signup_link}}" class="button">Go to Dashboard</a>
        <div class="welcome-card">
          <p style="margin: 0; font-size: 14px; color: #475569;">{{{welcome_message}}}</p>
        </div>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Welcome {{user_name}}!

Your account has been successfully created on {{project_name}}.

Access {{project_name}}: {{signup_link}}

You can now log in and start using {{project_name}} with your account credentials.

{{#if welcome_message}}
{{welcome_message}}

{{/if}}
If you have any questions or need help getting started, please don't hesitate to reach out to our support team.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{project_name}}', '{{signup_link}}', '{{welcome_message}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        project_name: 'My Project',
        signup_link: 'https://app.example.com',
        welcome_message: 'Get started by exploring your dashboard and creating your first resource.',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  login_notification: {
    subjectTemplate: 'New sign-in to your account',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Sign-In</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 24px; }
    .details { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; text-align: left; margin-bottom: 32px; }
    .detail-item { font-size: 14px; margin-bottom: 8px; }
    .detail-label { color: #64748b; font-weight: 600; display: inline-block; width: 80px; }
    .detail-value { color: #0f172a; }
    .warning { font-size: 14px; color: #64748b; margin-top: 24px; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">New Sign-In Detected</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, we noticed a new sign-in to your account on <strong>{{project_name}}</strong>.</p>
        <div class="details">
          <div class="detail-item"><span class="detail-label">Device:</span> <span class="detail-value">{{device_name}}</span></div>
          <div class="detail-item"><span class="detail-label">Location:</span> <span class="detail-value">{{location}}</span></div>
          <div class="detail-item"><span class="detail-label">IP:</span> <span class="detail-value">{{ip_address}}</span></div>
          <div class="detail-item"><span class="detail-label">Time:</span> <span class="detail-value">{{time}}</span></div>
        </div>
        <p class="warning">If this was you, you can safely ignore this email. If you don't recognize this activity, please secure your account immediately or contact support.</p>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

We detected a new sign-in to your account on {{project_name}}.

Details:
Device: {{device_name}}
Location: {{location}}
IP Address: {{ip_address}}
Time: {{time}}

If this was you, you can ignore this email.
If this wasn't you, please secure your account immediately.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{project_name}}', '{{device_name}}', '{{location}}', '{{ip_address}}', '{{time}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        project_name: 'My Project',
        device_name: 'Mac OS, Safari',
        location: 'New York, USA',
        ip_address: '192.168.1.1',
        time: 'Oct 23, 2026, 12:45 PM',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  },

  two_factor_auth: {
    subjectTemplate: 'Your authentication code: {{2fa_code}}',
    htmlTemplate: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your 2FA Code</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { width: 100%; table-layout: fixed; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { padding: 40px 40px 20px; text-align: center; }
    .logo { height: 40px; margin-bottom: 24px; }
    .content { padding: 0 40px 40px; text-align: center; line-height: 1.6; }
    .title { font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .text { font-size: 16px; color: #475569; margin-bottom: 32px; }
    .code-box { display: inline-block; padding: 20px 40px; background-color: #f1f5f9; border-radius: 12px; border: 2px dashed #cbd5e1; font-size: 32px; font-weight: 800; color: {{brand_color}}; letter-spacing: 4px; margin-bottom: 24px; }
    .footer { padding: 32px 40px; background-color: #f1f5f9; text-align: center; font-size: 13px; color: #64748b; }
    .expiry { font-size: 14px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        {{#if logo_url}}<img src="{{logo_url}}" alt="Logo" class="logo">{{/if}}
        <h1 class="title">Authentication Code</h1>
      </div>
      <div class="content">
        <p class="text">Hi {{user_name}}, please use the verification code below to securely sign in to <strong>{{project_name}}</strong>.</p>
        <div class="code-box">{{2fa_code}}</div>
        <p class="expiry">This code will expire in {{token_expiry}}.</p>
      </div>
      <div class="footer">
        <p>&copy; {{current_year}} {{company_name}}</p>
        {{#if support_email}}<a href="mailto:{{support_email}}" style="color: {{brand_color}}; text-decoration: none;">Support</a>{{/if}}
      </div>
    </div>
  </div>
</body>
</html>`,
    plainTextTemplate: `Hello {{user_name}},

Your authentication code for {{project_name}} is: {{2fa_code}}

This code will expire in {{token_expiry}}.

If you did not attempt to sign in, please secure your account immediately.

Best regards,
{{company_name}}`,
    variables: {
      available: ['{{user_name}}', '{{user_email}}', '{{project_name}}', '{{2fa_code}}', '{{token_expiry}}', '{{logo_url}}', '{{brand_color}}', '{{company_name}}', '{{support_email}}', '{{current_year}}'],
      examples: {
        user_name: 'John Doe',
        user_email: 'john@example.com',
        project_name: 'My Project',
        '2fa_code': '482015',
        token_expiry: '10 minutes',
        logo_url: 'https://cloudspak.com/logo.png',
        brand_color: '#3b82f6',
        company_name: 'CloudSpak',
        support_email: 'support@cloudspak.com',
        current_year: new Date().getFullYear().toString()
      }
    }
  }
}
