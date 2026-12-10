'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    RiMenuFill,
    RiCloseLine,
    RiDashboardLine,
    RiDatabase2Line,
    RiShieldLine,
    RiCloudLine,
    RiTerminalLine,
    RiTeamLine,
    RiKey2Line,
    RiWebhookLine,
    RiWifiLine,
    RiSettings4Line,
    RiLogoutBoxLine,
    RiHistoryLine,
    RiSearchEyeLine,
    RiCodeSSlashLine,
    RiFileSettingsLine
} from 'react-icons/ri'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useProject } from '@/context/ProjectContext'

const projectItems = [
    { name: 'Dashboard', href: '/dashboard', icon: RiDashboardLine },
    { name: 'Resources', href: '/resources', icon: RiDatabase2Line },
    {
        name: 'Authentication',
        href: '/authentication',
        icon: RiShieldLine,
        subItems: [
            { name: 'Directory', href: '/authentication?section=users' },
            { name: 'OAuth Providers', href: '/authentication?section=oauth' },
            { name: 'Sessions & Security', href: '/authentication?section=sessions-security' },
            { name: 'Email Templates', href: '/authentication?section=email-templates' },
            { name: 'Hosted UI', href: '/authentication?section=hosted' },
            { name: 'Endpoints', href: '/authentication?section=endpoints' },
            { name: 'Configuration', href: '/authentication?section=config' },
        ]
    },
    { name: 'Storage', href: '/storage', icon: RiCloudLine },
    {
        name: 'Edge Functions',
        href: '/edge-functions',
        icon: RiTerminalLine,
        subItems: [
            { name: 'Functions', href: '/edge-functions' },
            { name: 'Secrets', href: '/edge-functions/secrets' },
        ]
    },
    { name: 'Collaborators', href: '/collaborators', icon: RiTeamLine },
    { name: 'Webhooks', href: '/webhooks', icon: RiWebhookLine },
    { name: 'Realtime', href: '/realtime', icon: RiWifiLine },
    { name: 'Analytics', href: '/analytics', icon: RiDashboardLine },
    { name: 'Logs', href: '/logs', icon: RiFileSettingsLine },
    { name: 'Explorer', href: '/explorer', icon: RiCodeSSlashLine },
    { name: 'Settings', href: '/project-settings', icon: RiSettings4Line },
]

export default function MobileNav() {
    const [isOpen, setIsOpen] = useState(false)
    const pathname = usePathname()
    const { logout, user } = useAuth()
    const { activeProject } = useProject()

    const handleLinkClick = () => {
        setIsOpen(false)
    }

    const handleLogout = async () => {
        setIsOpen(false)
        await logout()
    }

    return (
        <div className="md:hidden">
            {/* Bottom Pill */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60]">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#111] text-white border border-white/10 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.5)] active:scale-95 transition-all"
                >
                    {isOpen ? (
                        <>
                            <RiCloseLine className="w-4 h-4" />
                            <span className="text-[11px] font-bold uppercase tracking-wider">Close</span>
                        </>
                    ) : (
                        <>
                            <RiMenuFill className="w-4 h-4" />
                            <span className="text-[11px] font-bold uppercase tracking-wider">Navigate</span>
                        </>
                    )}
                </button>
            </div>

            {/* Full Screen Overlay Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 100 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 100 }}
                        className="fixed inset-0 bg-black z-50 p-6 flex flex-col overflow-y-auto"
                    >
                        <div className="pt-8 pb-12 flex items-center justify-between border-b border-white/10 mb-8">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight text-white uppercase flex items-center gap-2">
                                    <RiCloudLine className="text-primary" />
                                    CloudSpak
                                </h2>
                                <p className="text-sm text-white/40 mt-1">
                                    {activeProject?.name || 'Developer Console'}
                                </p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-white uppercase">
                                {user?.name?.[0] || 'U'}
                            </div>
                        </div>

                        <nav className="grid grid-cols-2 gap-3 flex-1">
                            {projectItems.map((item) => {
                                const isActive = pathname === item.href
                                return (
                                    <div key={item.name} className="space-y-2">
                                        <Link
                                            href={item.href}
                                            onClick={handleLinkClick}
                                            className={`flex flex-col gap-2.5 p-4 rounded-2xl border transition-all ${isActive
                                                ? 'bg-primary/10 border-primary/20 text-white'
                                                : 'bg-white/5 border-white/5 text-white/60'
                                                }`}
                                        >
                                            <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                                            <span className="font-bold text-[12px] uppercase tracking-wide">{item.name}</span>
                                        </Link>

                                        {item.subItems && (
                                            <div className="grid grid-cols-1 gap-1.5 px-1">
                                                {item.subItems.map(sub => (
                                                    <Link
                                                        key={sub.name}
                                                        href={sub.href}
                                                        onClick={handleLinkClick}
                                                        className="text-[10px] font-bold text-white/30 uppercase tracking-widest hover:text-primary transition-colors py-1"
                                                    >
                                                        • {sub.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </nav>

                        <div className="mt-12 space-y-4 pb-24">
                            <Link
                                href="/settings"
                                onClick={handleLinkClick}
                                className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 text-white/60 w-full"
                            >
                                <RiSettings4Line className="w-6 h-6" />
                                <span className="font-semibold">Workspace Settings</span>
                            </Link>

                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 w-full active:bg-red-500/20"
                            >
                                <RiLogoutBoxLine className="w-6 h-6" />
                                <span className="font-semibold text-lg uppercase tracking-widest">Logout Session</span>
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
