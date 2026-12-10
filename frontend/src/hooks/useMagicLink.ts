'use client';

import { useState } from 'react';
import { formatAuthError } from '@/lib/authUtils';

export const useMagicLink = (projectId: string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const requestMagicLink = async (email: string, redirectUri: string) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/auth/request-magic-link`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, redirectUri }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to request magic link');
      }

      setSuccess(true);
      return await response.json();
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyMagicLink = async (token: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/auth/verify-magic-link`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to verify magic link');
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
    success,
    requestMagicLink,
    verifyMagicLink,
  };
};

export const useOAuth = (projectId: string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initiateOAuthLogin = async (
    provider: string,
    redirectUri: string
  ) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/oauth/initiate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider, redirectUri }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to initiate ${provider} login`);
      }

      const data = await response.json();
      window.location.href = data.authUrl; // Redirect to OAuth provider
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthCallback = async (
    provider: string,
    code: string,
    state: string
  ) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/projects/${projectId}/oauth/callback`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider, code, state }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to authenticate with provider');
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
    initiateOAuthLogin,
    handleOAuthCallback,
  };
};
