'use client'

import React from 'react'
import {
    Bell,
    AlertCircle,
    CheckCircle2,
    Info,
    Zap,
    MoreVertical,
    Check
} from 'lucide-react'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const notifications = [
    { id: 1, type: 'success', title: 'System Deployed', message: 'Resource "Tasks" has been successfully initialized in Project Delta.', time: '2 mins ago', read: false },
    { id: 2, type: 'warning', title: 'Usage Limit Warning', message: 'You have reached 80% of your monthly API call limit for the Free tier.', time: '1 hour ago', read: false },
    { id: 3, type: 'info', title: 'New Template Available', message: 'The "Marketplace" template is now available in the library.', time: '5 hours ago', read: true },
    { id: 4, type: 'error', title: 'Webhook Delivery Failed', message: 'Failed to deliver event "order.created" to endpoint https://api.store.com/hook.', time: '1 day ago', read: true },
]

const iconMap = {
    success: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-400/10' },
    warning: { icon: AlertCircle, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
    info: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    error: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
}

export default function NotificationsPage() {
    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <header className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight">Notifications</h2>
                    <p className="text-white/40 mt-1">Stay updated with your system events and alerts.</p>
                </div>
                <div className="flex gap-3">
                    <button className="glass px-4 py-2 rounded-xl text-sm font-medium hover:bg-white/5 flex items-center gap-2 text-white/60">
                        <Check className="w-4 h-4" />
                        Mark all as read
                    </button>
                </div>
            </header>

            <div className="space-y-4">
                {notifications.map((notif, i) => {
                    const style = iconMap[notif.type as keyof typeof iconMap]
                    return (
                        <motion.div
                            key={notif.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className={cn(
                                "glass p-6 rounded-[2rem] flex items-start gap-6 relative group transition-all duration-300",
                                !notif.read ? "border-primary/20 bg-white/[0.03]" : "opacity-60"
                            )}
                        >
                            {!notif.read && (
                                <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-8 bg-primary rounded-full" />
                            )}

                            <div className={cn("p-4 rounded-2xl flex-shrink-0", style.bg)}>
                                <style.icon className={cn("w-6 h-6", style.color)} />
                            </div>

                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-lg">{notif.title}</h4>
                                    <span className="text-[10px] uppercase font-black tracking-widest text-white/20">{notif.time}</span>
                                </div>
                                <p className="text-white/60 mt-2 text-sm leading-relaxed max-w-2xl">{notif.message}</p>

                                {!notif.read && (
                                    <div className="mt-4 flex gap-4">
                                        <button className="text-[10px] uppercase font-black tracking-widest text-primary hover:text-glow transition-all">
                                            Mark as read
                                        </button>
                                        <button className="text-[10px] uppercase font-black tracking-widest text-white/40 hover:text-white transition-all">
                                            Dismiss
                                        </button>
                                    </div>
                                )}
                            </div>

                            <button className="opacity-0 group-hover:opacity-100 p-2 hover:bg-white/5 rounded-xl transition-all">
                                <MoreVertical className="w-5 h-5 text-white/40" />
                            </button>
                        </motion.div>
                    )
                })}

                {/* Empty State / Bottom Info */}
                <div className="p-12 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
                    <div className="p-4 bg-white/5 w-16 h-16 rounded-3xl mx-auto mb-6 flex items-center justify-center">
                        <Zap className="w-8 h-8 text-white/20" />
                    </div>
                    <h3 className="text-xl font-bold text-white/40">You're all caught up!</h3>
                    <p className="text-sm text-white/20 mt-2">No new critical alerts for your active projects.</p>
                </div>
            </div>
        </div>
    )
}
