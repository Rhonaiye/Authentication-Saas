'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import React from 'react'

export interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  loading?: boolean
  error?: string | null
  children: React.ReactNode
  actions?: Array<{
    label: string
    onClick: () => void
    variant?: 'default' | 'secondary' | 'destructive'
  }>
}

/**
 * Bottom sheet drawer component for mobile layouts
 * Slides up from bottom with smooth animation
 * Matching styling with DetailDrawer for consistency
 */
export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  loading,
  error,
  children,
  actions
}: BottomSheetProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-50 flex flex-col max-h-[90vh] bg-black border-t border-[#1f1f1f] rounded-t-2xl"
          >
            {/* Handle Bar */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1 rounded-full bg-[#333]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f1f1f] flex-shrink-0">
              <div className="flex-1">
                <h2 className="text-lg font-bold text-white">{title}</h2>
                {subtitle && <p className="text-sm text-[#666] mt-1">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-[#1f1f1f] rounded-lg transition-colors text-[#666] hover:text-white ml-4 flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center p-6 min-h-[200px]">
                  <div className="animate-spin">
                    <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full" />
                  </div>
                </div>
              ) : error ? (
                <div className="p-6 text-center min-h-[200px] flex items-center justify-center">
                  <div className="text-red-500 text-sm">{error}</div>
                </div>
              ) : (
                children
              )}
            </div>

            {/* Footer with Actions */}
            {actions && actions.length > 0 && (
              <div className="border-t border-[#1f1f1f] p-4 flex flex-col gap-3 flex-shrink-0">
                {actions.map((action, i) => (
                  <button
                    key={i}
                    onClick={action.onClick}
                    className={`
                      px-4 py-3 rounded-lg font-semibold text-sm transition-all
                      ${action.variant === 'destructive'
                        ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
                        : action.variant === 'secondary'
                          ? 'bg-[#1f1f1f] text-[#999] hover:bg-[#2f2f2f] hover:text-white'
                          : 'bg-blue-500 text-white hover:bg-blue-600'
                      }
                    `}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
