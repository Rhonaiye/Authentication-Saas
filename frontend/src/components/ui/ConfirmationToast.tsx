'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, X, Check } from 'lucide-react'

interface ConfirmationToastProps {
    show: boolean
    title: string
    message: string
    onConfirm: () => void
    onCancel: () => void
    confirmText?: string
    cancelText?: string
    isLoading?: boolean
}

export const ConfirmationToast = ({
    show,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isLoading = false
}: ConfirmationToastProps) => {
    return (
        <AnimatePresence>
            {show && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4">
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col gap-4"
                    >
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-sm font-bold text-white tracking-tight">{title}</h4>
                                <p className="text-xs text-[#666] leading-relaxed">{message}</p>
                            </div>
                            <button
                                onClick={onCancel}
                                className="text-[#333] hover:text-white transition-colors p-1"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex items-center gap-3 ml-14">
                            <button
                                onClick={onConfirm}
                                disabled={isLoading}
                                className="bg-white text-black text-[11px] font-bold uppercase tracking-widest px-6 py-2 rounded-lg hover:bg-[#eaeaea] transition-all disabled:opacity-50 flex items-center gap-2"
                            >
                                {isLoading ? (
                                    <div className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                                ) : (
                                    <Check className="w-3 h-3" />
                                )}
                                {confirmText}
                            </button>
                            <button
                                onClick={onCancel}
                                disabled={isLoading}
                                className="text-[#444] hover:text-white text-[11px] font-bold uppercase tracking-widest px-4 py-2 transition-all"
                            >
                                {cancelText}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}
