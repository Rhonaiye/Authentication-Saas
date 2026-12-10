'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

interface Option {
    label: string
    value: string | number
}

interface DropdownProps {
    options: Option[]
    value: string | number
    onChange: (value: any) => void
    label?: string
    className?: string
}

export function Dropdown({ options, value, onChange, label, className }: DropdownProps) {
    const [isOpen, setIsOpen] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)

    const selectedOption = options.find(o => o.value === value)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <div className={cn("space-y-1.5", className)} ref={containerRef}>
            {label && <label className="text-[11px] font-bold text-[#444] uppercase tracking-wider">{label}</label>}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="v-input w-full flex items-center justify-between text-left group hover:border-[#333] transition-colors"
                >
                    <span className="text-white text-sm font-medium">{selectedOption?.label || 'Select...'}</span>
                    <ChevronDown className={cn("w-4 h-4 text-[#444] group-hover:text-[#888] transition-transform", isOpen && "rotate-180")} />
                </button>

                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            className="absolute z-50 left-0 right-0 mt-2 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg shadow-2xl overflow-hidden py-1"
                        >
                            {options.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value)
                                        setIsOpen(false)
                                    }}
                                    className={cn(
                                        "w-full px-4 py-2 text-sm text-left transition-colors",
                                        option.value === value
                                            ? "bg-white/5 text-white font-medium"
                                            : "text-[#888] hover:bg-white/[0.02] hover:text-white"
                                    )}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    )
}
