'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useTheme } from '@/context/ThemeContext'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface DetailDrawerAction {
    label: string
    onClick: () => void
    icon?: React.ReactNode
    variant?: 'default' | 'secondary' | 'destructive'
}

interface DetailDrawerProps {
    isOpen: boolean
    onClose: () => void
    title: string
    subtitle?: string
    loading?: boolean
    error?: string
    children: React.ReactNode
    actions?: DetailDrawerAction[]
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
    isOpen,
    onClose,
    title,
    subtitle,
    loading,
    error,
    children,
    actions = []
}) => {
    const { isDarkMode } = useTheme()

    // Theme-aware colors
    const bgColor = isDarkMode ? 'bg-[#0a0a0a]' : 'bg-white'
    const borderColor = isDarkMode ? 'border-[#2a2a2a]' : 'border-gray-200'
    const borderColorLight = isDarkMode ? 'border-[#1f1f1f]' : 'border-gray-100'
    const textColor = isDarkMode ? 'text-white' : 'text-gray-900'
    const subtextColor = isDarkMode ? 'text-[#666]' : 'text-gray-500'
    const iconColor = isDarkMode ? 'text-[#444] hover:text-white' : 'text-gray-400 hover:text-gray-900'
    const shadowColor = isDarkMode ? 'shadow-[-20px_0_50px_rgba(0,0,0,0.8)]' : 'shadow-[-20px_0_50px_rgba(0,0,0,0.1)]'

    return (
        <AnimatePresence mode="wait">
            {isOpen && (
                <>
                    {/* Backdrop with blur */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className={`fixed inset-0 z-40 ${isDarkMode ? 'bg-black/40' : 'bg-white/40'} backdrop-blur-sm`}
                    />

                    {/* Right Sidebar */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                        className="fixed right-0 top-0 bottom-0 z-50 w-[500px] max-w-[90vw] flex flex-col"
                    >
                        {/* Sidebar Container */}
                        <div className={`${bgColor} border-l ${borderColor} ${shadowColor} flex flex-col h-full`}>
                            {/* Inset Border Effect */}
                            <div className={`absolute inset-0 pointer-events-none border-l ${borderColorLight}`} />

                            {/* Header */}
                            <div className={`relative px-6 py-4 border-b ${borderColorLight} flex items-center justify-between ${bgColor} flex-shrink-0`}>
                                <div className="flex-1 min-w-0">
                                    <h2 className={`text-lg font-bold ${textColor} truncate`}>{title}</h2>
                                    {subtitle && (
                                        <p className={`text-sm ${subtextColor} mt-1 truncate`}>{subtitle}</p>
                                    )}
                                </div>
                                <button
                                    onClick={onClose}
                                    className={`p-2 ${iconColor} transition-colors flex-shrink-0 ml-2`}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Content - Scrollable */}
                            <div className="relative flex-1 overflow-y-auto custom-scrollbar">
                                {loading ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="text-center">
                                            <div className={`w-8 h-8 border-2 ${borderColorLight} border-t-blue-500 rounded-full animate-spin mx-auto mb-3`} />
                                            <p className={`${subtextColor} text-sm`}>Loading details...</p>
                                        </div>
                                    </div>
                                ) : error ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="text-center px-6">
                                            <p className="text-red-500 text-sm font-medium mb-2">Error</p>
                                            <p className={`${subtextColor} text-sm`}>{error}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="px-6 py-4">
                                        {children}
                                    </div>
                                )}
                            </div>

                            {/* Footer with Actions */}
                            {actions.length > 0 && (
                                <div className={`relative px-6 py-4 border-t ${borderColorLight} ${bgColor} flex items-center gap-3 flex-shrink-0 flex-wrap`}>
                                    {actions.map((action, i) => (
                                        <button
                                            key={i}
                                            onClick={action.onClick}
                                            className={cn(
                                                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 flex-shrink-0',
                                                action.variant === 'destructive'
                                                    ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
                                                    : action.variant === 'secondary'
                                                        ? 'bg-[#1f1f1f] text-[#999] hover:bg-[#2a2a2a] hover:text-white'
                                                        : 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20'
                                            )}
                                        >
                                            {action.icon && <span>{action.icon}</span>}
                                            {action.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}

export default DetailDrawer

