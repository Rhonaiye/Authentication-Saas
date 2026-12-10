'use client'

import MarketingNavbar from "@/components/MarketingNavbar";

export default function MarketingLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="relative min-h-screen bg-[#020202] font-sans">
            <MarketingNavbar />
            {children}
        </div>
    );
}
