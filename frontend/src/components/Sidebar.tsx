'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
    RiDashboardLine,
    RiDatabase2Line,
    RiWebhookLine,
    RiCodeSSlashLine,
    RiMessage3Line,
    RiNotification4Line,
    RiFileSettingsLine,
    RiSettings4Line,
    RiCloudLine,
    RiLogoutBoxLine,
    RiTeamLine,
    RiKey2Line,
    RiShieldLine,
    RiTerminalLine,
    RiWifiLine,
    RiArrowRightSLine,
} from 'react-icons/ri'
import { motion } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useAuth } from '@/context/AuthContext'
import { useProject } from '@/context/ProjectContext'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const platformItems = [
    { name: 'Dashboard', href: '/dashboard', icon: RiDashboardLine },
    { name: 'Billing', href: '/billing', icon: RiKey2Line },
    { name: 'Settings', href: '/settings', icon: RiSettings4Line },
]

const projectItems = [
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

export default function Sidebar() {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const { logout, user } = useAuth()
    const { activeProject, projects, setActiveProject } = useProject()
    const [expandedItems, setExpandedItems] = React.useState<string[]>([])

    React.useEffect(() => {
        if (pathname.startsWith('/authentication')) {
            setExpandedItems(prev => prev.includes('Authentication') ? prev : [...prev, 'Authentication'])
        }
    }, [pathname])

    const toggleExpand = (name: string) => {
        setExpandedItems(prev =>
            prev.includes(name)
                ? prev.filter(i => i !== name)
                : [...prev, name]
        )
    }

    const renderNavItem = (item: any) => {
        const isActive = pathname === item.href || (item.subItems && pathname.startsWith(item.href))
        const isExpanded = expandedItems.includes(item.name)

        return (
            <div key={item.name} className="space-y-1">
                <div className="flex items-center gap-1">
                    <Link
                        href={item.href}
                        className={cn(
                            "flex items-center gap-3 px-3 py-1.5 rounded-md transition-all duration-200 group relative flex-1",
                            isActive && !item.subItems
                                ? "bg-[#111] text-white border border-[#333]"
                                : "text-[#888] hover:text-white hover:bg-[#111]"
                        )}
                    >
                        <item.icon className={cn(
                            "w-3.5 h-3.5",
                            isActive ? "text-white" : "text-[#444] group-hover:text-[#888]"
                        )} />
                        <span className="text-[13px] font-medium flex-1">{item.name}</span>
                        {item.badge && (
                            <span className="text-[10px] font-bold text-blue-500 bg-blue-500/10 px-1.5 py-0.5 rounded leading-none">
                                {item.badge}
                            </span>
                        )}
                    </Link>
                    {item.subItems && (
                        <button
                            onClick={() => toggleExpand(item.name)}
                            className="p-1.5 hover:bg-[#111] rounded-md text-[#444] hover:text-white transition-colors"
                        >
                            <motion.div
                                animate={{ rotate: isExpanded ? 90 : 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <RiArrowRightSLine className="w-4 h-4" />
                            </motion.div>
                        </button>
                    )}
                </div>

                {item.subItems && isExpanded && (
                    <div className="ml-9 space-y-1 border-l border-[#1f1f1f]">
                        {item.subItems.map((sub: any) => {
                            const subHrefPath = sub.href.split('?')[0]
                            const subHrefQuery = sub.href.split('?')[1] || ''
                            const isSubActive = pathname === subHrefPath && searchParams.toString() === subHrefQuery

                            return (
                                <Link
                                    key={sub.name}
                                    href={sub.href}
                                    className={cn(
                                        "block px-3 py-1 text-[12px] font-medium transition-colors",
                                        isSubActive
                                            ? "text-white"
                                            : "text-[#666] hover:text-white"
                                    )}
                                >
                                    {sub.name}
                                </Link>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    return (
        <aside className="hidden md:flex w-64 bg-black h-screen fixed left-0 top-0 flex flex-col z-50 border-r border-[#1f1f1f]">
            <div className="p-6 pb-8 flex items-center gap-3">
                <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                    <RiCloudLine className="w-5 h-5 text-black" />
                </div>
                <h1 className="text-sm font-bold tracking-tight text-white uppercase">CloudSpak</h1>
            </div>

            <nav className="flex-1 px-3 overflow-y-auto space-y-8 pb-8">
                <div className="space-y-1">
                    <p className="px-3 text-[11px] font-medium text-[#444] uppercase tracking-wider mb-2">Workspace</p>
                    {platformItems.map(renderNavItem)}
                </div>

                <div className="space-y-1">
                    <p className="px-3 text-[11px] font-medium text-[#444] uppercase tracking-wider mb-2">Project</p>
                    <div className="px-3">
                        <select
                            value={activeProject?.id || ''}
                            onChange={(e) => {
                                const proj = projects.find(p => p.id === e.target.value)
                                if (proj) setActiveProject(proj)
                            }}
                            className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] font-medium text-white outline-none focus:border-[#333] appearance-none cursor-pointer"
                            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23444'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7' /%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '1rem' }}
                        >
                            {!activeProject && <option value="" disabled>Select Project</option>}
                            {projects.map(proj => (
                                <option key={proj.id} value={proj.id}>
                                    {proj.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    <p className="px-3 text-[11px] font-medium text-[#444] uppercase tracking-wider mb-2">Project Tools</p>
                    {activeProject ? (
                        <div className="space-y-1">
                            {projectItems.map(renderNavItem)}
                        </div>
                    ) : (
                        <div className="px-3">
                            <div className="p-3 bg-[#050505] border border-[#1f1f1f] rounded text-center">
                                <p className="text-[11px] text-[#444] leading-relaxed">Select a project to access tools.</p>
                            </div>
                        </div>
                    )}
                </div>
            </nav>

            <div className="p-4 border-t border-[#1f1f1f] bg-black">
                <div className="flex items-center gap-3 mb-4 px-2">
                    <div className="w-7 h-7 rounded-full bg-[#111] border border-[#333] flex items-center justify-center text-[10px] font-bold text-white">
                        {user?.name?.[0] || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-white truncate leading-tight">{user?.name || 'User'}</p>
                        <p className="text-[10px] text-[#666] truncate leading-tight">{user?.email}</p>
                    </div>
                </div>

                <button
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-[#888] hover:text-white hover:bg-[#111] transition-all text-xs font-medium border border-transparent hover:border-[#333]"
                >
                    <RiLogoutBoxLine className="w-4 h-4" />
                    Logout
                </button>
            </div>
        </aside>
    )
}
