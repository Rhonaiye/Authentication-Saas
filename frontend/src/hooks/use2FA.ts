'use client';

import { useState } from 'react';
import { getAuthHeaders, formatAuthError } from '@/lib/authUtils';

interface Session {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  deviceType: string;
  lastActivity: Date;
  isTrusted: boolean;
}

export const use2FA = (projectId: string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setupTwoFA = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/2fa/setup`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to setup 2FA');
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const confirmTwoFA = async (otp: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/2fa/confirm`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ token: otp }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to confirm 2FA');
      }

      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const disableTwoFA = async (password: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/2fa/disable`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ password }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to disable 2FA');
      }

      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (otp: string, useBackupCode: boolean = false) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/verify-otp`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ token: otp, useBackupCode }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to verify OTP');
      }

      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    setupTwoFA,
    confirmTwoFA,
    disableTwoFA,
    verifyOTP,
  };
};

export const useSessions = (projectId: string) => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/sessions`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }

      const data = await response.json();
      setSessions(data.sessions || []);
      return data;
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const revokeSession = async (sessionId: string) => {
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/sessions/${sessionId}/revoke`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to revoke session');
      }

      setSessions(sessions.filter((s) => s.id !== sessionId));
      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    }
  };

  const revokeAllOtherSessions = async () => {
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/sessions/revoke-all-other`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to revoke sessions');
      }

      setSessions([]);
      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    }
  };

  return {
    sessions,
    loading,
    error,
    fetchSessions,
    revokeSession,
    revokeAllOtherSessions,
  };
};
