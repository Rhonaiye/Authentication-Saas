import { FileCode, Globe, Terminal, Server, Zap } from 'lucide-react'

// Endpoint-specific code examples
const endpointExamples: Record<string, Record<string, any>> = {
  signup: {
    js: { label: 'JavaScript', icon: FileCode, code: `async function signup(name, email, password) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/signup\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ name, email, password })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  localStorage.setItem('auth_token', data.accessToken);
  return data.user;
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def signup(name, email, password):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/signup"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"name": name, "email": email, "password": password}

    response = requests.post(url, json=payload, headers=headers)
    if response.status_code != 201:
        raise Exception(response.json().get("message"))

    data = response.json()
    return {"user": data["user"], "token": data["accessToken"]}` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/signup \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Express.js backend - register a new user
app.post('/signup', async (req, res) => {
  try {
    const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/signup\`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY
      },
      body: JSON.stringify(req.body)
    });
    const user = await response.json();
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Cloudflare Worker / Deno Deploy
export default {
  async fetch(request) {
    if (request.method === 'POST') {
      const body = await request.json();
      const res = await fetch('https://api.cloudspak.com/api/projects/{projectId}/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': PROJECT_API_KEY
        },
        body: JSON.stringify(body)
      });
      return new Response(res.body, { status: res.status });
    }
  }
}` }
  },
  login: {
    js: { label: 'JavaScript', icon: FileCode, code: `async function login(email, password, otp) {
  const payload = { email, password };
  if (otp) payload.otp = otp; // If 2FA is enabled

  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/login\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  localStorage.setItem('auth_token', data.accessToken);
  return { user: data.user, session: data.session };
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def login(email, password, otp=None):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/login"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"email": email, "password": password}
    if otp:
        payload["otp"] = otp

    response = requests.post(url, json=payload, headers=headers)
    if response.status_code != 200:
        raise Exception(response.json().get("message"))

    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `# Login without 2FA
curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/login \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"email": "john@example.com", "password": "SecurePass123!"}'

# Login with 2FA OTP
curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/login \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"email": "john@example.com", "password": "SecurePass123!", "otp": "123456"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Express.js - verify login token
app.post('/verify-login', async (req, res) => {
  const { email, password } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/login\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  // Set secure HTTP-only cookie
  res.cookie('session', data.accessToken, { httpOnly: true, secure: true });
  res.json({ user: data.user });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Next.js API Route
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { email, password } = await request.json();

  const res = await fetch('https://api.cloudspak.com/api/projects/{projectId}/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.API_KEY!
    },
    body: JSON.stringify({ email, password })
  });

  return NextResponse.json(await res.json(), { status: res.status });
}` }
  },
  'forgot-password': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function requestPasswordReset(email) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/forgot-password\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ email })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  return { message: "Check your email for password reset link" };
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def request_password_reset(email):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/forgot-password"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, json={"email": email}, headers=headers)
    if response.status_code != 200:
        raise Exception(response.json().get("message"))

    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/forgot-password \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"email": "john@example.com"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Send password reset email
app.post('/password-reset-request', async (req, res) => {
  const { email } = req.body;

  try {
    await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/forgot-password\`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY
      },
      body: JSON.stringify({ email })
    });

    res.json({ message: "Password reset email sent" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Trigger password reset via queue
export async function sendPasswordReset(email: string) {
  const response = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/forgot-password\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ email })
    }
  );
  return response.json();
}` }
  },
  'reset-password': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function resetPassword(token, newPassword) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/reset-password\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ token, password: newPassword })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  return { message: "Password reset successfully" };
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def reset_password(token, new_password):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/reset-password"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"token": token, "password": new_password}

    response = requests.post(url, json=payload, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/reset-password \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{
    "token": "reset_token_from_email",
    "password": "NewSecurePass123!"
  }'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Confirm password reset with token
app.post('/confirm-password-reset', async (req, res) => {
  const { token, password } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/reset-password\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ token, password })
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Next.js server action
'use server'

export async function confirmPasswordReset(token: string, password: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/reset-password\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ token, password })
    }
  );
  return res.json();
}` }
  },
  '2fa-setup': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function setup2FA(accessToken) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/2fa/setup\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  const data = await response.json();
  return {
    qrCode: data.qrCode,      // Scan with authenticator app
    secret: data.secret,      // Backup secret key
    backupCodes: data.backupCodes  // Emergency codes
  };
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def setup_2fa(access_token):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/2fa/setup"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/setup \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Generate 2FA QR code
app.post('/setup-2fa', authenticate, async (req, res) => {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/2fa/setup\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  // Send QR code to frontend for scanning
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Setup 2FA in Next.js
export async function setup2FA(accessToken: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/setup\`,
    {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  '2fa-confirm': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function confirm2FA(accessToken, otp) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/2fa/confirm\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ token: otp })  // 6-digit OTP
  });

  return response.json();
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def confirm_2fa(access_token, otp):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/2fa/confirm"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, json={"token": otp}, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/confirm \\
  -H "Authorization: Bearer {access_token}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"token": "123456"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Verify OTP and enable 2FA
app.post('/confirm-2fa', authenticate, async (req, res) => {
  const { otp } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/2fa/confirm\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ token: otp })
  });

  return res.json(await response.json());
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Confirm 2FA OTP
export async function confirm2FA(accessToken: string, otp: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/confirm\`,
    {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ token: otp })
    }
  );
  return res.json();
}` }
  },
  '2fa-disable': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function disable2FA(accessToken, password) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/2fa/disable\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ password })
  });

  return response.json();
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def disable_2fa(access_token, password):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/2fa/disable"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, json={"password": password}, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/disable \\
  -H "Authorization: Bearer {access_token}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"password": "your-password"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Disable 2FA with password confirmation
app.post('/disable-2fa', authenticate, async (req, res) => {
  const { password } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/2fa/disable\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ password })
  });

  return res.json(await response.json());
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Disable 2FA
export async function disable2FA(accessToken: string, password: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/2fa/disable\`,
    {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ password })
    }
  );
  return res.json();
}` }
  },
  'magic-request': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function requestMagicLink(email) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/magic-link/request\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ email })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  return { message: "Check your email for passwordless login link" };
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def request_magic_link(email):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/magic-link/request"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, json={"email": email}, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/magic-link/request \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"email": "user@example.com"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Send magic link to user
app.post('/request-magic-link', async (req, res) => {
  const { email } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/magic-link/request\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ email })
  });

  const data = await response.json();
  res.json({ message: "Magic link sent to email" });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Request magic link via API Route
export async function requestMagicLink(email: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/magic-link/request\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ email })
    }
  );
  return res.json();
}` }
  },
  'magic-verify': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function verifyMagicLink(token) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/magic-link/verify\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ token })  // Token from email link
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  localStorage.setItem('auth_token', data.accessToken);
  return data.user;
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def verify_magic_link(token):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/magic-link/verify"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, json={"token": token}, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/magic-link/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"token": "magic_link_token_from_email"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Verify magic link token
app.post('/verify-magic-link', async (req, res) => {
  const { token } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/magic-link/verify\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ token })
  });

  const data = await response.json();
  res.cookie('session', data.accessToken, { httpOnly: true });
  res.json({ user: data.user });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Verify magic link in Next.js
export async function verifyMagicLink(token: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/magic-link/verify\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ token })
    }
  );
  return res.json();
}` }
  },
  'me': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function getCurrentUser(accessToken) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/me\`, {
    method: 'GET',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  if (!response.ok) throw new Error('Unauthorized');

  const data = await response.json();
  return data.user;  // { id, email, name, role, twoFactorEnabled, ... }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def get_current_user(access_token):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/me"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.get(url, headers=headers)
    if response.status_code != 200:
        raise Exception("Unauthorized")

    return response.json()["user"]` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X GET https://api.cloudspak.com/api/projects/{projectId}/auth/me \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Verify user token and get profile
app.get('/user-profile', authenticate, async (req, res) => {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/me\`, {
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data.user);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Get current user in middleware
export async function getCurrentUser(token: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/me\`,
    {
      headers: {
        'Authorization': \`Bearer \${token}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  'sessions-list': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function listActiveSessions(accessToken) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/sessions\`, {
    method: 'GET',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  const data = await response.json();
  return data.sessions;  // [{ id, device_name, ip, device_type, created_at, ... }, ...]
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def list_sessions(access_token):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/sessions"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.get(url, headers=headers)
    return response.json()["sessions"]` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X GET https://api.cloudspak.com/api/projects/{projectId}/auth/sessions \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Get all active sessions for user
app.get('/my-sessions', authenticate, async (req, res) => {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/sessions\`, {
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// List sessions in Next.js
export async function listSessions(accessToken: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/sessions\`,
    {
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  'session-revoke': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function revokeSession(accessToken, sessionId) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/sessions/\${sessionId}\`, {
    method: 'DELETE',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  return response.json();  // { message: "Session revoked" }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def revoke_session(access_token, session_id):
    url = f"https://api.cloudspak.com/api/projects/${'{'}{projectId}{'}'}/auth/sessions/{session_id}"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.delete(url, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X DELETE https://api.cloudspak.com/api/projects/{projectId}/auth/sessions/{sessionId} \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Remote logout - revoke session from device
app.delete('/logout-device/:sessionId', authenticate, async (req, res) => {
  const { sessionId } = req.params;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/sessions/\${sessionId}\`, {
    method: 'DELETE',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Revoke a session
export async function revokeSession(accessToken: string, sessionId: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/sessions/\${sessionId}\`,
    {
      method: 'DELETE',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  'session-trust': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function trustDevice(accessToken, sessionId) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/sessions/\${sessionId}/trust\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  return response.json();  // Mark device as trusted, skip 2FA on next login
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def trust_device(access_token, session_id):
    url = f"https://api.cloudspak.com/api/projects/${'{'}{projectId}{'}'}/auth/sessions/{session_id}/trust"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.post(url, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/sessions/{sessionId}/trust \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Mark device as trusted
app.post('/trust-device/:sessionId', authenticate, async (req, res) => {
  const { sessionId } = req.params;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/sessions/\${sessionId}/trust\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json({ message: "Device marked as trusted" });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Trust current device
export async function trustDevice(accessToken: string, sessionId: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/sessions/\${sessionId}/trust\`,
    {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  'revoke-token': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function revokeToken(accessToken, tokenToRevoke, reason) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/revoke-token\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ token: tokenToRevoke, reason })
  });

  return response.json();
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def revoke_token(access_token, token_to_revoke, reason="user_request"):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/revoke-token"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"token": token_to_revoke, "reason": reason}

    response = requests.post(url, json=payload, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/revoke-token \\
  -H "Authorization: Bearer {access_token}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"token": "jwt_to_revoke", "reason": "user_request"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Blacklist a JWT token
app.post('/revoke-token', authenticate, async (req, res) => {
  const { token, reason } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/revoke-token\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ token, reason })
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Revoke a JWT token
export async function revokeToken(accessToken: string, token: string, reason: string = "user_request") {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/revoke-token\`,
    {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${accessToken}\`,
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ token, reason })
    }
  );
  return res.json();
}` }
  },
  'activity': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function getSuspiciousActivity(accessToken, page = 1, limit = 50) {
  const url = new URL(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/suspicious-activity\`);
  url.searchParams.append('page', page);
  url.searchParams.append('limit', limit);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  return response.json();  // { activities: [...], total, page }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def get_suspicious_activity(access_token, page=1, limit=50):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/suspicious-activity"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "x-api-key": "${'{api_key}'}"
    }
    params = {"page": page, "limit": limit}

    response = requests.get(url, headers=headers, params=params)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X GET "https://api.cloudspak.com/api/projects/{projectId}/auth/suspicious-activity?page=1&limit=50" \\
  -H "Authorization: Bearer {access_token}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Get audit logs of suspicious activity
app.get('/audit-logs', authenticate, async (req, res) => {
  const { page = 1, limit = 50 } = req.query;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/suspicious-activity?page=\${page}&limit=\${limit}\`, {
    headers: {
      'Authorization': \`Bearer \${req.user.token}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Get suspicious activity logs
export async function getSuspiciousActivity(accessToken: string, page: number = 1, limit: number = 50) {
  const url = new URL('https://api.cloudspak.com/api/projects/{projectId}/auth/suspicious-activity');
  url.searchParams.append('page', page.toString());
  url.searchParams.append('limit', limit.toString());

  const res = await fetch(url, {
    headers: {
      'Authorization': \`Bearer \${accessToken}\`,
      'x-api-key': process.env.API_KEY!
    }
  });
  return res.json();
}` }
  },
  'jwks': {
    js: { label: 'JavaScript', icon: FileCode, code: `// Fetch JWKS at edge (cached for 1 hour)
async function getJWKS() {
  const response = await fetch(
    \`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/.well-known/jwks.json\`,
    { headers: { 'x-api-key': '${'{activeProject.api_key}'}' } }
  );

  return response.json();  // { keys: [{ kty, kid, n, e, use, alg }, ...] }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests
from jose import jwt

# Fetch public JWKS for JWT verification
def get_jwks():
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/.well-known/jwks.json"
    response = requests.get(url)
    return response.json()

# Use JWKS to verify JWT
jwks = get_jwks()
payload = jwt.get_unverified_claims(token)
# Use jwks to validate signature` },
    curl: { label: 'cURL', icon: Terminal, code: `# Fetch JWKS for JWT verification
curl -X GET https://api.cloudspak.com/api/projects/{projectId}/auth/.well-known/jwks.json \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Verify JWT at backend using JWKS
import * as jose from 'jose';

const JWKS_URL = \`https://api.cloudspak.com/api/projects/\${projectId}/auth/.well-known/jwks.json\`;

async function verifyJWT(token) {
  const JWKS = jose.createRemoteJWKSet(new URL(JWKS_URL));

  const { payload } = await jose.jwtVerify(token, JWKS, {
    issuer: \`cloudspak:\${projectId}\`,
    audience: projectId,
  });

  return payload;
}` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Verify JWT at Cloudflare Workers / Edge
import * as jose from 'jose';

export async function verifyAtEdge(token: string) {
  const JWKS = jose.createRemoteJWKSet(
    new URL('https://api.cloudspak.com/api/projects/{projectId}/auth/.well-known/jwks.json')
  );

  const { payload } = await jose.jwtVerify(token, JWKS, {
    issuer: 'cloudspak:{projectId}',
    audience: '{projectId}',
  });

  return payload;
}` }
  },
  'stats': {
    js: { label: 'JavaScript', icon: FileCode, code: `async function getAuthStats(apiKey) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/stats\`, {
    method: 'GET',
    headers: {
      'Authorization': \`Bearer \${apiKey}\`,
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  return response.json();  // { total_users, monthly_active_users, active_sessions, ... }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def get_auth_stats(api_key):
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/stats"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.get(url, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X GET https://api.cloudspak.com/api/projects/{projectId}/auth/stats \\
  -H "Authorization: Bearer {api_key}" \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Fetch auth analytics (requires API key or admin token)
app.get('/auth-analytics', authenticate, async (req, res) => {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/stats\`, {
    headers: {
      'Authorization': \`Bearer \${API_KEY}\`,
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Get auth analytics
export async function getAuthStats(apiKey: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/stats\`,
    {
      headers: {
        'Authorization': \`Bearer \${apiKey}\`,
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  },
  'hosted-config': {
    js: { label: 'JavaScript', icon: FileCode, code: `// Fetch hosted auth UI configuration (public endpoint)
async function getHostedUIConfig() {
  const response = await fetch(
    \`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/hosted/config\`
  );

  return response.json();  // { name, logo, branding, features, ... }
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def get_hosted_config():
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/hosted/config"
    response = requests.get(url)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `# Public endpoint - no auth required
curl -X GET https://api.cloudspak.com/api/projects/{projectId}/auth/hosted/config` },
    backend: { label: 'Server-Side', icon: Server, code: `// Fetch hosted UI config from backend
app.get('/hosted-config', async (req, res) => {
  try {
    const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/hosted/config\`);
    const config = await response.json();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Get hosted UI config
export async function getHostedUIConfig() {
  const res = await fetch(
    'https://api.cloudspak.com/api/projects/{projectId}/auth/hosted/config'
  );
  return res.json();
}` }
  },
  'hosted-exchange': {
    js: { label: 'JavaScript', icon: FileCode, code: `// OAuth2 Authorization Code Exchange
// Called after user is redirected back from OAuth provider (Google, GitHub, etc.)
async function exchangeAuthCode(code, redirectUri = window.location.origin) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/auth/hosted/exchange\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ code })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  localStorage.setItem('auth_token', data.accessToken);
  localStorage.setItem('refresh_token', data.refreshToken);
  return data.user;
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def exchange_auth_code(code):
    """
    OAuth2 flow: After user authenticates with provider and gets authorization code,
    exchange it for access tokens.
    """
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/auth/hosted/exchange"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"code": code}

    response = requests.post(url, json=payload, headers=headers)
    if response.status_code != 200:
        raise Exception(response.json().get("message"))

    data = response.json()
    return {
        "access_token": data["accessToken"],
        "refresh_token": data["refreshToken"],
        "user": data["user"]
    }` },
    curl: { label: 'cURL', icon: Terminal, code: `# OAuth2 Authorization Code Grant
# Step 1: User logs in at /hosted/{projectId}?provider=google
# Step 2: Provider redirects back with ?code=AUTH_CODE
# Step 3: Exchange code for tokens

curl -X POST https://api.cloudspak.com/api/projects/{projectId}/auth/hosted/exchange \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"code": "authorization_code_from_provider"}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Backend: Exchange OAuth authorization code for tokens
app.post('/oauth-callback', async (req, res) => {
  const { code } = req.body;

  // Exchange code for tokens
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/auth/hosted/exchange\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ code })
  });

  const data = await response.json();

  // Set secure HTTP-only cookies
  res.cookie('access_token', data.accessToken, { httpOnly: true, secure: true });
  res.cookie('refresh_token', data.refreshToken, { httpOnly: true, secure: true });

  res.json({ user: data.user });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Next.js API Route: OAuth callback handler
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { code } = await request.json();

  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/auth/hosted/exchange\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ code })
    }
  );

  const data = await res.json();
  const response = NextResponse.json({ user: data.user });
  response.cookies.set('token', data.accessToken, { httpOnly: true });
  return response;
}` }
  },
  'oauth-initiate': {
    js: { label: 'JavaScript', icon: FileCode, code: `// Start OAuth provider flow
// Redirects user to provider consent screen
async function initiateOAuthLogin(provider, scopes = ['email', 'profile']) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/oauth/initiate\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ provider, scopes })
  });

  const data = await response.json();
  // Redirect user to provider consent screen
  window.location.href = data.authorizationUrl;
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def initiate_oauth_login(provider, scopes=['email', 'profile']):
    """Start OAuth flow - returns URL to redirect user to provider"""
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/oauth/initiate"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"provider": provider, "scopes": scopes}

    response = requests.post(url, json=payload, headers=headers)
    data = response.json()
    return data["authorizationUrl"]  # Redirect user here` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/oauth/initiate \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{"provider": "google", "scopes": ["email", "profile"]}'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Initiate OAuth login flow
app.post('/oauth-login', async (req, res) => {
  const { provider, scopes } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/oauth/initiate\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ provider, scopes })
  });

  const data = await response.json();
  res.json({ redirectUrl: data.authorizationUrl });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Initiate OAuth login
export async function initiateOAuthLogin(provider: string, scopes: string[] = ['email', 'profile']) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/oauth/initiate\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ provider, scopes })
    }
  );
  return res.json();
}` }
  },
  'oauth-callback': {
    js: { label: 'JavaScript', icon: FileCode, code: `// Handle OAuth provider callback
// Called when provider redirects back with authorization code
async function handleOAuthCallback(provider, code, state) {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/oauth/callback\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': '${'{activeProject.api_key}'}'
    },
    body: JSON.stringify({ provider, code, state })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message);

  localStorage.setItem('auth_token', data.accessToken);
  return data.user;
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def handle_oauth_callback(provider, code, state):
    """Handle OAuth provider callback with authorization code"""
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/oauth/callback"
    headers = {
        "Content-Type": "application/json",
        "x-api-key": "${'{api_key}'}"
    }
    payload = {"provider": provider, "code": code, "state": state}

    response = requests.post(url, json=payload, headers=headers)
    return response.json()` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X POST https://api.cloudspak.com/api/projects/{projectId}/oauth/callback \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: {api_key}" \\
  -d '{
    "provider": "google",
    "code": "authorization_code_from_provider",
    "state": "state_parameter"
  }'` },
    backend: { label: 'Server-Side', icon: Server, code: `// Handle OAuth callback from provider
app.post('/oauth-callback', async (req, res) => {
  const { provider, code, state } = req.body;

  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/oauth/callback\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY
    },
    body: JSON.stringify({ provider, code, state })
  });

  const data = await response.json();
  res.json({ user: data.user, token: data.accessToken });
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// OAuth callback handler
export async function handleOAuthCallback(provider: string, code: string, state: string) {
  const res = await fetch(
    \`https://api.cloudspak.com/api/projects/{projectId}/oauth/callback\`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.API_KEY!
      },
      body: JSON.stringify({ provider, code, state })
    }
  );
  return res.json();
}` }
  },
  'oauth-providers': {
    js: { label: 'JavaScript', icon: FileCode, code: `// Get list of available OAuth providers
async function getAvailableProviders() {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/${'{activeProject.id}'}/oauth/providers\`, {
    method: 'GET',
    headers: {
      'x-api-key': '${'{activeProject.api_key}'}'
    }
  });

  const data = await response.json();
  return data.providers;  // ['google', 'github', 'microsoft', ...]
}` },
    py: { label: 'Python', icon: Globe, code: `import requests

def get_oauth_providers():
    url = "https://api.cloudspak.com/api/projects/${'{projectId}'}/oauth/providers"
    headers = {
        "x-api-key": "${'{api_key}'}"
    }

    response = requests.get(url, headers=headers)
    return response.json()["providers"]` },
    curl: { label: 'cURL', icon: Terminal, code: `curl -X GET https://api.cloudspak.com/api/projects/{projectId}/oauth/providers \\
  -H "x-api-key: {api_key}"` },
    backend: { label: 'Server-Side', icon: Server, code: `// Get configured OAuth providers
app.get('/available-providers', async (req, res) => {
  const response = await fetch(\`https://api.cloudspak.com/api/projects/\${projectId}/oauth/providers\`, {
    headers: {
      'x-api-key': API_KEY
    }
  });

  const data = await response.json();
  res.json(data);
});` },
    edge: { label: 'Edge Function', icon: Zap, code: `// Get available OAuth providers
export async function getOAuthProviders() {
  const res = await fetch(
    'https://api.cloudspak.com/api/projects/{projectId}/oauth/providers',
    {
      headers: {
        'x-api-key': process.env.API_KEY!
      }
    }
  );
  return res.json();
}` }
  }
};

export const getCodeExamples = (activeProject: any, endpointId: string = 'login') => {
  if (!activeProject) return {
    js: { label: 'JavaScript', icon: FileCode, code: '' },
    py: { label: 'Python', icon: Globe, code: '' },
    curl: { label: 'cURL', icon: Terminal, code: '' },
    backend: { label: 'Server-Side', icon: Server, code: '' },
    edge: { label: 'Edge Function', icon: Zap, code: '' }
  }

  // Get endpoint-specific examples
  const examples = endpointExamples[endpointId] || endpointExamples['login'];

  // Replace placeholders with actual project details
  return {
    js: {
      ...examples.js,
      code: examples.js.code
        .replace(/\$\{activeProject\.id\}/g, activeProject.id)
        .replace(/\$\{activeProject\.api_key\}/g, activeProject.api_key || 'YOUR_API_KEY')
    },
    py: {
      ...examples.py,
      code: examples.py.code
        .replace(/\$\{projectId\}/g, activeProject.id)
        .replace(/\$\{api_key\}/g, activeProject.api_key || 'YOUR_API_KEY')
    },
    curl: {
      ...examples.curl,
      code: examples.curl.code
        .replace(/\{projectId\}/g, activeProject.id)
        .replace(/\{api_key\}/g, activeProject.api_key || 'YOUR_API_KEY')
    },
    backend: {
      ...examples.backend,
      code: examples.backend.code
        .replace(/\$\{projectId\}/g, activeProject.id)
    },
    edge: {
      ...examples.edge,
      code: examples.edge.code
        .replace(/\{projectId\}/g, activeProject.id)
    }
  }
}

export const getEndpointDefinitions = (projectId: string) => [
  { id: 'signup', title: 'User Signup', method: 'POST', path: `/projects/${projectId}/auth/signup`, desc: 'Register with password policy enforcement.', payload: { name: 'string', email: 'string', password: 'string' }, res: { user: '{...}', accessToken: 'string' } },
  { id: 'login', title: 'User Login', method: 'POST', path: `/projects/${projectId}/auth/login`, desc: 'Login with lockout protection + optional 2FA.', payload: { email: 'string', password: 'string', otp: '?string' }, res: { user: '{...}', accessToken: 'string', session: '{...}' } },
  { id: 'forgot-password', title: 'Request Password Reset', method: 'POST', path: `/projects/${projectId}/auth/forgot-password`, desc: 'Send password reset link via email.', payload: { email: 'string' }, res: { message: 'string' } },
  { id: 'reset-password', title: 'Confirm Password Reset', method: 'POST', path: `/projects/${projectId}/auth/reset-password`, desc: 'Reset password with token from email.', payload: { token: 'string', password: 'string' }, res: { message: 'string' } },
  { id: '2fa-setup', title: 'Setup 2FA', method: 'POST', path: `/projects/${projectId}/auth/2fa/setup`, desc: 'Generate QR code and backup codes for TOTP setup.', payload: 'Authorization: Bearer <token>', res: { qrCode: 'dataURL', secret: 'string', backupCodes: '[]' } },
  { id: '2fa-confirm', title: 'Confirm 2FA', method: 'POST', path: `/projects/${projectId}/auth/2fa/confirm`, desc: 'Verify OTP to activate secondary authentication.', payload: { token: '6-digit OTP' }, res: { message: 'string' } },
  { id: '2fa-disable', title: 'Disable 2FA', method: 'POST', path: `/projects/${projectId}/auth/2fa/disable`, desc: 'Disable 2FA (requires password confirmation).', payload: { password: 'string' }, res: { message: 'string' } },
  { id: 'magic-request', title: 'Magic Link Request', method: 'POST', path: `/projects/${projectId}/auth/magic-link/request`, desc: 'Send passwordless sign-in link via email.', payload: { email: 'string' }, res: { message: 'string' } },
  { id: 'magic-verify', title: 'Magic Link Verify', method: 'POST', path: `/projects/${projectId}/auth/magic-link/verify`, desc: 'Verify magic link token and issue access tokens.', payload: { token: 'string' }, res: { user: '{...}', accessToken: 'string' } },
  { id: 'me', title: 'Identity Introspection', method: 'GET', path: `/projects/${projectId}/auth/me`, desc: 'Verify a user token and get their full profile.', payload: 'Authorization: Bearer <token>', res: { user: '{ id, email, role, ... }' } },
  { id: 'sessions-list', title: 'Active Sessions', method: 'GET', path: `/projects/${projectId}/auth/sessions`, desc: 'List all active device sessions with intelligence.', payload: 'Authorization: Bearer <token>', res: { sessions: '[{ device_name, ip, device_type, ... }]' } },
  { id: 'session-revoke', title: 'Revoke Session', method: 'DELETE', path: `/projects/${projectId}/auth/sessions/{id}`, desc: 'Revoke a specific device session (remote logout).', payload: 'Authorization: Bearer <token>', res: { message: 'string' } },
  { id: 'session-trust', title: 'Trust Device', method: 'POST', path: `/projects/${projectId}/auth/sessions/{id}/trust`, desc: 'Mark a device session as trusted.', payload: 'Authorization: Bearer <token>', res: { session: '{...}' } },
  { id: 'revoke-token', title: 'Revoke Token', method: 'POST', path: `/projects/${projectId}/auth/revoke-token`, desc: 'Blacklist a specific JWT token.', payload: { token: 'string', reason: '?string' }, res: { message: 'string' } },
  { id: 'activity', title: 'Suspicious Activity', method: 'GET', path: `/projects/${projectId}/auth/suspicious-activity`, desc: 'Audit security events and suspicious logins.', payload: 'Query: ?page=1&limit=50', res: { activities: '[...]', total: 'number' } },
  { id: 'jwks', title: 'Edge JWKS', method: 'GET', path: `/projects/${projectId}/auth/.well-known/jwks.json`, desc: 'Public key set for stateless JWT verification at the edge. Aggressively cached (1hr).', payload: 'Public Endpoint', res: { keys: '[{ kty, kid, n, e, ... }]' } },
  { id: 'stats', title: 'Auth Analytics', method: 'GET', path: `/projects/${projectId}/auth/stats`, desc: 'Fetch project auth usage metrics (MAU, active sessions, etc.).', payload: 'Authorization: Bearer <API_KEY>', res: { total_users: 'number', monthly_active_users: 'number', active_sessions: 'number' } },
  { id: 'hosted-config', title: 'Get UI Config', method: 'GET', path: `/projects/${projectId}/auth/hosted/config`, desc: 'Fetch branding and feature settings for the hosted auth page.', payload: 'Public Endpoint', res: { name: 'string', branding: '{...}', hosted_ui: '{...}' } },
  { id: 'hosted-exchange', title: 'Exchange Auth Code', method: 'POST', path: `/projects/${projectId}/auth/hosted/exchange`, desc: 'Exchange a short-lived auth code for project access tokens (OAuth2 flow).', payload: { code: 'string' }, res: { accessToken: 'string', refreshToken: 'string', user: '{...}' } },
  { id: 'oauth-initiate', title: 'Initiate OAuth Flow', method: 'POST', path: `/projects/${projectId}/oauth/initiate`, desc: 'Start OAuth provider authorization flow (Google, GitHub, etc).', payload: { provider: 'string', scopes: '[]?' }, res: { authorizationUrl: 'string' } },
  { id: 'oauth-callback', title: 'Handle OAuth Callback', method: 'POST', path: `/projects/${projectId}/oauth/callback`, desc: 'Process OAuth provider callback and get access tokens.', payload: { provider: 'string', code: 'string', state: '?string' }, res: { user: '{...}', accessToken: 'string' } },
  { id: 'oauth-providers', title: 'List OAuth Providers', method: 'GET', path: `/projects/${projectId}/oauth/providers`, desc: 'Get list of available OAuth providers configured for this project.', payload: 'Public Endpoint', res: { providers: '[string]' } }
]
