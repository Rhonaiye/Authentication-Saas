'use client'

import Sidebar from "@/components/Sidebar";
import MobileNav from "@/components/MobileNav";
import { ProjectProvider } from "@/context/ProjectContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { Sun, Moon } from 'lucide-react'

function ConsoleLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isDarkMode, setIsDarkMode } = useTheme()

    return (
        <ProjectProvider>
            <RealtimeProvider autoConnect={true}>
                <div className={`flex flex-col md:flex-row min-h-screen ${isDarkMode ? 'dark bg-black text-white' : 'bg-white text-black'}`}>
                    <Sidebar />

                    <MobileNav />

                    <main className="w-full md:ml-64 flex-1 min-h-screen bg-transparent px-4 sm:px-6 md:px-8 py-4 md:py-8">
                        {/* Theme Toggle */}
                        <div className="fixed top-4 right-4 md:top-6 md:right-8 z-30">
                            <button
                                onClick={() => setIsDarkMode(!isDarkMode)}
                                className={`p-2 rounded-lg border transition-all ${isDarkMode
                                    ? 'bg-[#111] border-[#1f1f1f] text-yellow-400 hover:bg-[#1f1f1f]'
                                    : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                                    }`}
                                title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                            >
                                {isDarkMode ? (
                                    <Sun className="w-5 h-5" />
                                ) : (
                                    <Moon className="w-5 h-5" />
                                )}
                            </button>
                        </div>

                        <div className="max-w-7xl mx-auto w-full h-full">
                            {children}
                        </div>
                    </main>
                </div>
            </RealtimeProvider>
        </ProjectProvider>
    );
}

export default function ConsoleLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ThemeProvider>
            <ConsoleLayoutContent>{children}</ConsoleLayoutContent>
        </ThemeProvider>
    )
}
