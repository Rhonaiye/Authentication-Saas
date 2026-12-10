'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { use2FA } from '@/hooks/use2FA';
import {
  get2FATempToken,
  clear2FATempToken,
  storeTokens,
  formatAuthError,
} from '@/lib/authUtils';
import { useAuth } from '@/context/AuthContext';
import { Suspense } from 'react';

function OTPForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get('projectId') || '';

  const [otp, setOtp] = useState('');
  const [backupCode, setBackupCode] = useState('');
  const [tab, setTab] = useState<'otp' | 'backup'>('otp');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { checkAuth } = useAuth();
  const { verifyOTP } = use2FA(projectId);

  useEffect(() => {
    const tempToken = get2FATempToken();
    if (!tempToken) {
      router.push(`/login?projectId=${projectId}`);
    }
    inputRef.current?.focus();
  }, [projectId, router]);

  const handleOTPChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 6) value = value.slice(0, 6);
    setOtp(value);
    setError(null);
  };

  const handleBackupCodeChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    let value = e.target.value.toUpperCase().replace(/[^A-Z0-9\s\-]/g, '');
    setBackupCode(value);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = tab === 'otp' ? otp : backupCode.replace(/[\s\-]/g, '');

      if (!token || token.length === 0) {
        setError('Please enter a valid code');
        setLoading(false);
        return;
      }

      await verifyOTP(token, tab === 'backup');

      const tempToken = get2FATempToken();
      if (!tempToken) {
        setError('Session expired');
        setLoading(false);
        return;
      }

      // Assuming the API response includes tokens
      // This is a simplified version - actual implementation depends on your API
      clear2FATempToken();
      checkAuth();
      router.push('/dashboard');
    } catch (err) {
      const message = formatAuthError(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg p-8">
          <h1 className="text-2xl font-bold text-white mb-2">
            Two-Factor Authentication
          </h1>
          <p className="text-sm text-gray-400 mb-6">
            Enter the code from your authenticator app or use a backup code
          </p>

          {/* Tab Switcher */}
          <div className="flex gap-2 mb-6 p-1 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg">
            <button
              onClick={() => {
                setTab('otp');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded transition-colors text-sm font-medium ${tab === 'otp'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              Authenticator
            </button>
            <button
              onClick={() => {
                setTab('backup');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded transition-colors text-sm font-medium ${tab === 'backup'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              Backup Code
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={tab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {tab === 'otp' ? (
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Enter 6-Digit Code
                  </label>
                  <input
                    ref={inputRef}
                    type="text"
                    value={otp}
                    onChange={handleOTPChange}
                    placeholder="000000"
                    maxLength={6}
                    className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-white text-center text-2xl tracking-widest placeholder-gray-600 focus:outline-none focus:border-blue-500"
                    disabled={loading}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Enter Backup Code
                  </label>
                  <input
                    type="text"
                    value={backupCode}
                    onChange={handleBackupCodeChange}
                    placeholder="XXXX-XXXX-XXXX"
                    className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-white text-center placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono"
                    disabled={loading}
                  />
                </div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-red-500/10 border border-red-500/50 rounded text-sm text-red-400"
                >
                  {error}
                </motion.div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-medium rounded transition-colors"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
            </motion.form>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

export default function OTPPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#000000] flex items-center justify-center text-white">Loading...</div>}>
      <OTPForm />
    </Suspense>
  );
}
