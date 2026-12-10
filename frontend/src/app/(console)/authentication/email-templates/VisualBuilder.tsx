'use client'

import React from 'react'
import {
    Type,
    Link as LinkIcon,
    Image as ImageIcon,
    Palette,
    Minus,
    AlignLeft,
    Layout,
    CheckCircle2,
    Lock
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface VisualBuilderProps {
    data: any
    onChange: (newData: any) => void
    variables: string[]
}

export function VisualBuilder({ data, onChange, variables }: VisualBuilderProps) {
    const updateField = (field: string, value: any) => {
        onChange({ ...data, [field]: value })
    }

    return (
        <div className="bg-[#050505] p-6 space-y-8">
            {/* Header / Identity */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <Layout className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Brand Assets</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="v-card !p-5 border-white/[0.03] bg-white/[0.01]">
                        <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest mb-3">Primary Theme Color</label>
                        <div className="flex items-center gap-3 bg-white/[0.02] border border-white/[0.05] rounded-xl p-3 inline-flex">
                            <div className="relative shrink-0">
                                <div
                                    className="w-10 h-10 rounded-lg border border-white/10 shadow-lg"
                                    style={{ backgroundColor: data.brandColor || '#000000' }}
                                />
                                <input
                                    type="color"
                                    value={data.brandColor || '#000000'}
                                    onChange={(e) => updateField('brandColor', e.target.value)}
                                    className="w-8 h-8 rounded border-none bg-transparent cursor-pointer p-0"
                                />
                            </div>
                            <input
                                type="text"
                                value={data.brandColor || '#000000'}
                                onChange={(e) => updateField('brandColor', e.target.value)}
                                className="bg-transparent text-xs font-mono text-white outline-none w-20"
                            />
                        </div>
                    </div>

                    <div className="v-card !p-5 border-white/[0.03] bg-white/[0.01] space-y-4">
                        <div className="flex items-center justify-between">
                            <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Logo Config (URL)</label>
                            <div className="flex bg-white/[0.02] border border-white/[0.05] rounded-lg p-0.5">
                                {(['left', 'center', 'right'] as const).map((align) => (
                                    <button
                                        key={align}
                                        onClick={() => updateField('logoAlignment', align)}
                                        className={cn(
                                            "px-2 py-1 rounded text-[10px] font-bold transition-all",
                                            (data.logoAlignment || 'center') === align
                                                ? "bg-blue-500 text-white shadow-sm"
                                                : "text-gray-500 hover:text-gray-300"
                                        )}
                                    >
                                        {align.charAt(0).toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center gap-3 bg-white/[0.02] border border-white/[0.05] rounded-xl p-3">
                            <ImageIcon className="w-5 h-5 text-blue-500/50 shrink-0" />
                            <input
                                type="text"
                                value={data.logoUrl || ''}
                                onChange={(e) => updateField('logoUrl', e.target.value)}
                                placeholder="https://yourbrand.com/logo.png"
                                className="bg-transparent text-xs font-mono text-white outline-none w-full placeholder:text-white/10"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Content Section */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <Type className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Messaging Content</span>
                </div>

                <div className="v-card !p-5 border-white/[0.03] bg-white/[0.01] space-y-6">
                    <div className="space-y-2">
                        <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Main Headline</label>
                        <input
                            type="text"
                            value={data.headline || ''}
                            onChange={(e) => updateField('headline', e.target.value)}
                            className="w-full bg-transparent text-lg font-display font-medium text-white outline-none placeholder:text-white/5"
                            placeholder="Verify your email"
                        />
                    </div>

                    <div className="space-y-2 pt-4 border-t border-white/[0.03]">
                        <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Body Text</label>
                        <textarea
                            value={data.body || ''}
                            onChange={(e) => updateField('body', e.target.value)}
                            rows={6}
                            className="w-full bg-transparent text-xs font-sans text-gray-400 leading-relaxed outline-none resize-none placeholder:text-white/5"
                            placeholder="Please click the button to continue."
                        />
                    </div>
                </div>
            </section>

            {/* Action Section */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <LinkIcon className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Call to Action</span>
                </div>

                <div className="v-card !p-5 border-white/[0.03] bg-white/[0.01] space-y-6">
                    <div className="space-y-2">
                        <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Button Text (Label)</label>
                        <input
                            type="text"
                            value={data.buttonText || ''}
                            onChange={(e) => updateField('buttonText', e.target.value)}
                            className="w-full bg-white/[0.02] border border-white/[0.05] p-3 rounded-lg text-xs font-bold text-white outline-none focus:border-blue-500/50 transition-colors"
                            placeholder="Continue"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Button Padding</label>
                            <input
                                type="text"
                                value={data.buttonPadding || '7px 32px'}
                                onChange={(e) => updateField('buttonPadding', e.target.value)}
                                className="w-full bg-white/[0.02] border border-white/[0.05] p-3 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500/50 transition-colors"
                                placeholder="7px 32px"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Button Style</label>
                            <div
                                onClick={() => updateField('buttonUnderline', !data.buttonUnderline)}
                                className="flex items-center gap-2 bg-white/[0.02] border border-white/[0.05] p-3 rounded-lg cursor-pointer hover:bg-white/[0.04] transition-colors"
                            >
                                <div className={cn(
                                    "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                                    data.buttonUnderline ? "bg-blue-500 border-blue-500" : "border-white/20"
                                )}>
                                    {data.buttonUnderline && <CheckCircle2 className="w-3 h-3 text-white" />}
                                </div>
                                <span className="text-[10px] text-gray-400 font-medium">Underlined Text</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 relative group">
                        <div className="flex items-center justify-between">
                            <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Button Destination URL</label>
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20">
                                <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                                <span className="text-[8px] font-bold text-blue-400 uppercase tracking-tighter">System Managed</span>
                            </div>
                        </div>
                        <div className="relative">
                            <input
                                type="text"
                                value={data.buttonUrl || ''}
                                readOnly
                                className="w-full bg-white/[0.01] border border-white/[0.03] p-3 pr-10 rounded-lg text-xs font-mono text-gray-500 cursor-not-allowed outline-none select-none transition-all"
                                placeholder="{{verification_link}}"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Lock className="w-3 h-3 text-gray-700" />
                            </div>
                        </div>
                        <p className="text-[9px] text-gray-600 font-medium leading-relaxed italic">
                            This URL is automatically generated by CloudSpak to ensure secure token handling. Individual customization is restricted for this template type.
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer Section */}
            <section className="space-y-4 pb-20">
                <div className="flex items-center gap-2 mb-4">
                    <AlignLeft className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Footer & Compliance</span>
                </div>

                <div className="v-card !p-5 border-white/[0.03] bg-white/[0.01] space-y-4">
                    <div className="space-y-2">
                        <label className="block text-[9px] uppercase font-black text-[#555] tracking-widest">Footer Content</label>
                        <textarea
                            value={data.footer || ''}
                            onChange={(e) => updateField('footer', e.target.value)}
                            rows={3}
                            className="w-full bg-transparent text-[10px] font-sans text-gray-500 leading-relaxed outline-none resize-none placeholder:text-white/5"
                            placeholder="Company address, unsubscribe links, etc."
                        />
                    </div>
                </div>
            </section>
        </div>
    )
}
