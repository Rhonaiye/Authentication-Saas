/**
 * Test Email Modal Component
 * Modal to send test/preview emails
 */

'use client'

import React, { useState } from 'react'
import { Send, Mail, Loader2, Check, X, AlertCircle } from 'lucide-react'
import { EmailTemplateType } from './constants'

interface TestEmailModalProps {
  isOpen: boolean
  onClose: () => void
  templateType: EmailTemplateType
  projectId: string
  onSend: (email: string, variables?: Record<string, any>) => Promise<void>
  isLoading?: boolean
}

export const TestEmailModal: React.FC<TestEmailModalProps> = ({
  isOpen,
  onClose,
  templateType,
  projectId,
  onSend,
  isLoading = false
}) => {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  if (!isOpen) return null

  const handleSend = async () => {
    if (!email) {
      setErrorMessage('Email address is required')
      setStatus('error')
      return
    }

    setStatus('sending')
    setErrorMessage('')

    try {
      await onSend(email)
      setStatus('success')
      setEmail('')
      setTimeout(() => {
        setStatus('idle')
        onClose()
      }, 2000)
    } catch (error) {
      setStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'Failed to send test email')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-slate-900 border border-white/10 rounded-lg shadow-2xl w-full max-w-md mx-4 animate-in fade-in duration-300">
        <div className="flex items-center gap-2 px-3 py-3 border-b border-white/10">
          <Mail className="w-4 h-4 text-blue-400" />
          <h2 className="font-semibold text-white text-sm">Send Test Email</h2>
          <button
            onClick={onClose}
            className="ml-auto p-0.5 hover:bg-white/10 rounded transition-colors disabled:opacity-50"
            disabled={isLoading}
          >
            <X className="w-4 h-4 text-white/60 hover:text-white" />
          </button>
        </div>

        <div className="px-3 py-3 space-y-2">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-white">
              Recipient Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (status === 'error') setStatus('idle')
              }}
              placeholder="test@example.com"
              className="w-full px-2 py-1.5 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent text-white placeholder-white/30 text-xs transition-all"
              disabled={isLoading}
            />
            <p className="text-xs text-white/40">
              Send test to verify template
            </p>
          </div>

          {status === 'error' && errorMessage && (
            <div className="flex gap-2 p-2 bg-red-500/10 rounded-lg border border-red-500/30 animate-in fade-in duration-300">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-300 break-all">{errorMessage}</p>
            </div>
          )}

          {status === 'success' && (
            <div className="flex gap-2 p-2 bg-green-500/10 rounded-lg border border-green-500/30 animate-in fade-in duration-300">
              <Check className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-green-300">Email sent!</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 px-3 py-3 border-t border-white/10 bg-white/5">
          <button
            onClick={onClose}
            className="flex-1 px-3 py-1.5 border border-white/10 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 font-medium text-xs"
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center justify-center gap-1 disabled:opacity-50 font-medium text-xs active:scale-95"
            disabled={isLoading || !email}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Send
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
