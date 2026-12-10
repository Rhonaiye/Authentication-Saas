// Token Management
export const storeTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  localStorage.setItem('tokenExpiresAt', (Date.now() + 24 * 60 * 60 * 1000).toString());
};

export const getAccessToken = (): string | null => {
  const token = localStorage.getItem('accessToken');
  const expiresAt = localStorage.getItem('tokenExpiresAt');

  if (!token || !expiresAt || Date.now() > parseInt(expiresAt)) {
    return null;
  }

  return token;
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem('refreshToken');
};

export const get2FATempToken = (): string | null => {
  const token = localStorage.getItem('tempToken2FA');
  const expiresAt = localStorage.getItem('tempToken2FAExpire');

  if (!token || !expiresAt || Date.now() > parseInt(expiresAt)) {
    return null;
  }

  return token;
};

export const store2FATempToken = (token: string) => {
  localStorage.setItem('tempToken2FA', token);
  localStorage.setItem('tempToken2FAExpire', (Date.now() + 5 * 60 * 1000).toString()); // 5 min
};

export const clear2FATempToken = () => {
  localStorage.removeItem('tempToken2FA');
  localStorage.removeItem('tempToken2FAExpire');
};

export const clearAuthTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('tokenExpiresAt');
  localStorage.removeItem('tempToken2FA');
  localStorage.removeItem('tempToken2FAExpire');
};

// Backup Code Formatting
export const formatBackupCodes = (codes: string[]): string[] => {
  return codes.map((code) => code.toUpperCase());
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

export const copyBackupCodesToClipboard = async (codes: string[]): Promise<boolean> => {
  const formatted = codes.join('\n');
  return copyToClipboard(formatted);
};

// Error Handling
export const formatAuthError = (error: any): string => {
  if (typeof error === 'string') {
    return error;
  }

  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.message) {
    return error.message;
  }

  return 'An authentication error occurred';
};

// API Configuration
export const getAuthHeaders = (): Record<string, string> => {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};
