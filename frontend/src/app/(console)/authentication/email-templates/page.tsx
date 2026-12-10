'use client'

import React, { useState, useEffect } from 'react'
import { useProject } from '@/context/ProjectContext'
import { apiSvc } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Send,
  Eye,
  Settings2,
  ChevronRight,
  Smartphone,
  Info,
  Save,
  Trash2
} from 'lucide-react'
import {
  RiArrowLeftLine,
  RiArchiveLine,
  RiDeleteBinLine,
  RiMailLine,
  RiMore2Line,
  RiArrowDownSLine,
  RiShareForwardLine,
  RiReplyLine,
  RiReplyAllLine
} from 'react-icons/ri'
import { VariableReference } from './VariableReference'
import { TemplatePreview } from './TemplatePreview'
import { TestEmailModal } from './TestEmailModal'
import { VisualBuilder } from './VisualBuilder'
import {
  generateEmailHtml,
  parseHtmlToData,
  renderTemplate,
  VisualBuilderData
} from './templateEngine'
import { EmailTemplateType, TEMPLATE_TYPES, TEMPLATE_VARIABLES } from './constants'

interface EmailTemplate {
  _id?: string
  projectId: string
  type: EmailTemplateType
  subjectTemplate: string
  htmlTemplate: string
  variables: {
    available: string[]
    examples: Record<string, any>
  }
  isCustom: boolean
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export default function EmailTemplatesPage() {
  const { activeProject } = useProject()

  const [selectedType, setSelectedType] = useState<EmailTemplateType>('verification')
  const [templates, setTemplates] = useState<Record<EmailTemplateType, EmailTemplate | null>>({
    verification: null,
    password_reset: null,
    magic_link: null,
    role_change: null,
    project_invitation: null,
    signup_confirmation: null,
    login_notification: null,
    two_factor_auth: null
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [subjectTemplate, setSubjectTemplate] = useState('')
  const [htmlTemplate, setHtmlTemplate] = useState('')
  const [builderData, setBuilderData] = useState<VisualBuilderData>({
    brandColor: '#3b82f6',
    logoUrl: '',
    headline: '',
    body: '',
    buttonText: '',
    buttonUrl: '',
    footer: ''
  })
  const [hasChanges, setHasChanges] = useState(false)

  const [showVariables, setShowVariables] = useState(false)
  const [testEmailOpen, setTestEmailOpen] = useState(false)
  const [testEmailLoading, setTestEmailLoading] = useState(false)
  const [selectorOpen, setSelectorOpen] = useState(false)

  useEffect(() => {
    if (activeProject?.id) {
      loadTemplates()
    }
  }, [activeProject?.id])

  useEffect(() => {
    const template = templates[selectedType]
    setSubjectTemplate(template?.subjectTemplate || TEMPLATE_TYPES[selectedType].defaultSubject)
    const html = template?.htmlTemplate || ''
    setHtmlTemplate(html)

    const parsed = parseHtmlToData(html)
    if (parsed && (parsed.headline || parsed.body)) {
      setBuilderData(parsed)
    } else {
      const type = selectedType
      let primaryVar = '{{verification_link}}'
      if (type === 'password_reset') primaryVar = '{{reset_password_link}}'
      if (type === 'magic_link') primaryVar = '{{magic_link}}'
      if (type === 'project_invitation') primaryVar = '{{invite_link}}'
      if (type === 'signup_confirmation') primaryVar = '{{signup_link}}'
      if (type === 'login_notification' || type === 'two_factor_auth') primaryVar = ''

      setBuilderData({
        brandColor: '#000000',
        logoUrl: '{{logo_url}}',
        logoAlignment: 'center',
        headline: TEMPLATE_TYPES[selectedType].defaultSubject,
        body: 'Please click the button below to proceed with your request.',
        buttonText: 'Continue',
        buttonUrl: primaryVar,
        buttonPadding: '7px 32px',
        buttonUnderline: false,
        footer: 'Sent by CloudSpak &copy; {{current_year}}'
      })
    }
    setHasChanges(false)
  }, [selectedType, templates])

  useEffect(() => {
    if (loading) return
    const rawHtml = generateEmailHtml(builderData)
    const examples = {
      ...TEMPLATE_VARIABLES[selectedType].examples,
      project_name: activeProject?.name || 'Your Project',
      company_name: activeProject?.name || 'Your Company'
    }
    const rendered = renderTemplate(rawHtml, examples)
    setHtmlTemplate(rendered)
  }, [builderData, loading, selectedType, activeProject])

  const renderedSubject = React.useMemo(() => {
    const examples = {
      ...TEMPLATE_VARIABLES[selectedType].examples,
      project_name: activeProject?.name || 'Your Project',
      company_name: activeProject?.name || 'Your Company'
    }
    return renderTemplate(subjectTemplate, examples)
  }, [subjectTemplate, selectedType, activeProject])

  const loadTemplates = async () => {
    setLoading(true)
    try {
      const response = await apiSvc.listEmailTemplates(activeProject!.id)
      const loaded = { ...templates }
        ; (response.data || response).forEach((t: EmailTemplate) => {
          loaded[t.type] = t
        })
      setTemplates(loaded)
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to synchronize templates' })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!hasChanges) return
    setSaving(true)
    setMessage(null)
    try {
      await apiSvc.updateEmailTemplate(activeProject!.id, selectedType, {
        subjectTemplate,
        htmlTemplate,
        variables: TEMPLATE_VARIABLES[selectedType]
      })
      setMessage({ type: 'success', text: 'Template deployed to production' })
      setHasChanges(false)
      await loadTemplates()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to save template' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 5000)
    }
  }

  const handleReset = async () => {
    if (!confirm('Are you sure? This will discard custom changes and reset to system default.')) return
    setSaving(true)
    try {
      await apiSvc.resetEmailTemplate(activeProject!.id, selectedType)
      setMessage({ type: 'success', text: 'Template reset to system default' })
      await loadTemplates()
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to reset template' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 5000)
    }
  }

  const handleTestEmail = async (email: string) => {
    setTestEmailLoading(true)
    try {
      await apiSvc.previewEmailTemplate(activeProject!.id, selectedType, email)
      setTestEmailOpen(false)
      setMessage({ type: 'success', text: 'Test email dispatched' })
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to send test email')
    } finally {
      setTestEmailLoading(false)
      setTimeout(() => setMessage(null), 5000)
    }
  }

  const currentTemplate = templates[selectedType]

  if (loading && !Object.values(templates).some(t => t !== null)) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-white/20 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-[#050505] rounded-2xl border border-white/10 shadow-2xl relative">
      {/* Visual Studio Header */}
      <header className="h-20 border-b border-white/[0.05] bg-white/[0.02] px-4 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-50 backdrop-blur-md">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded bg-white/5 border border-white/10 flex items-center justify-center">
              <Mail className="w-4 h-4 text-white/60" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xs font-bold text-white uppercase tracking-wider">Studio</h1>
              <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                <span className="text-white/40">Email</span>
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-white/5 mx-1 sm:mx-2 shrink-0" />

          {/* Template Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setSelectorOpen(!selectorOpen)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-md hover:bg-white/10 transition-colors"
            >
              <span className="text-[10px] sm:text-xs font-bold text-white uppercase tracking-tight">
                {TEMPLATE_TYPES[selectedType].label}
              </span>
              <Settings2 className={cn("w-3 h-3 text-gray-500 transition-transform", selectorOpen && "rotate-90")} />
            </button>

            {selectorOpen && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-[#0a0a0a] border border-white/10 rounded-lg shadow-2xl p-1 animate-in fade-in slide-in-from-top-2 duration-150">
                {(Object.keys(TEMPLATE_TYPES) as EmailTemplateType[]).map(type => (
                  <button
                    key={type}
                    onClick={() => { setSelectedType(type); setSelectorOpen(false) }}
                    className={cn(
                      "w-full px-3 py-2 text-left text-[11px] font-bold uppercase tracking-tight rounded transition-all flex items-center justify-between group",
                      selectedType === type
                        ? "bg-white text-black"
                        : "text-gray-500 hover:text-white hover:bg-white/5"
                    )}
                  >
                    {type.replace('_', ' ')}
                    {selectedType === type && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden md:flex">
            {message && (
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider animate-in fade-in slide-in-from-right-4",
                message.type === 'success' ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
              )}>
                {message.text}
              </div>
            )}
          </div>

          <button
            onClick={() => setTestEmailOpen(true)}
            className="flex items-center justify-center gap-2 w-10 sm:w-auto h-9 sm:h-auto sm:px-3 sm:py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#666] hover:text-white transition-colors border border-white/5 rounded hover:bg-white/5"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden lg:block">Test</span>
          </button>

          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className={cn(
              "flex items-center justify-center gap-2 h-9 sm:h-auto px-4 sm:py-1.5 text-[10px] font-bold uppercase tracking-widest rounded transition-all shadow-sm",
              hasChanges
                ? "bg-white text-black hover:bg-gray-200"
                : "bg-white/5 text-gray-500 cursor-not-allowed border border-white/5"
            )}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span className="hidden sm:block">Deploy</span>
          </button>

          <div className="h-6 w-px bg-white/5 mx-0 sm:mx-1 shrink-0" />

          <button
            onClick={handleReset}
            disabled={!currentTemplate?.isCustom || saving}
            className="p-1.5 text-gray-600 hover:text-red-400 transition-colors disabled:opacity-30"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex flex-row">
        {/* Left Side: Editor Section */}
        <div className="flex-1 flex flex-col border-r border-white/[0.05] min-w-0">
          {/* Editor Header / Tooling */}
          <div className="h-10 border-b border-white/[0.05] bg-white/[0.02] px-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Settings2 className="w-3 h-3 text-gray-500" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Configuration</span>
              </div>
              {currentTemplate?.isCustom && (
                <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-400 text-[9px] font-bold uppercase tracking-tighter border border-blue-500/20 rounded">
                  Custom Overlay
                </span>
              )}
            </div>
            <button
              onClick={() => setShowVariables(!showVariables)}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold uppercase transition-colors rounded",
                showVariables ? "text-white bg-white/10" : "text-gray-500 hover:text-white"
              )}
            >
              <Info className="w-3 h-3" />
              Variable Map
            </button>
          </div>

          {/* Source Panels */}
          <div className="flex-1 flex flex-col min-h-0 bg-[#050505] relative">
            {/* Subject Line */}
            <div className="px-6 py-4 border-b border-white/[0.03] shrink-0">
              <label className="block text-[9px] uppercase font-black text-[#555] tracking-[0.2em] mb-2 px-1">Email Subject Line</label>
              <input
                value={subjectTemplate}
                onChange={e => { setSubjectTemplate(e.target.value); setHasChanges(true) }}
                className="w-full bg-transparent text-lg font-display font-medium text-white outline-none placeholder:text-white/5"
                placeholder="Enter subject template..."
              />
            </div>

            <VisualBuilder
              data={builderData}
              onChange={(newData) => {
                setBuilderData(newData);
                setHasChanges(true);
              }}
              variables={TEMPLATE_VARIABLES[selectedType].available}
            />

            {/* Variable Side Panel (Overlaid) */}
            {showVariables && (
              <div className="absolute top-0 right-0 bottom-0 w-72 bg-black/90 backdrop-blur-xl border-l border-white/10 z-20 shadow-2xl animate-in slide-in-from-right duration-200">
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
                  <span className="text-[10px] font-black uppercase text-white tracking-widest">Available Mappings</span>
                  <button onClick={() => setShowVariables(false)} className="text-gray-500 hover:text-white">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="h-full overflow-y-auto pb-20">
                  <VariableReference templateType={selectedType} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Preview Section (Gmail Mobile) */}
        <div className="hidden lg:flex w-[400px] flex-col bg-[#020202] border-l border-white/[0.05] shrink-0 sticky top-14 h-[calc(100vh-16px)]">
          <div className="h-10 border-b border-white/[0.05] bg-white/[0.02] px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Mail className="w-3 h-3 text-gray-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Gmail Preview</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-tighter">Live</span>
            </div>
          </div>

          <div className="flex-1 p-6 flex justify-center items-start bg-[#111111] overflow-y-auto scrollbar-hide">
            {/* Gmail Mobile Hardware Mockup */}
            <div className="w-[300px] h-[600px] border-[10px] border-zinc-900 rounded-[2.5rem] overflow-hidden shadow-2xl relative bg-white flex flex-col ring-1 ring-white/10 shrink-0 mb-10">

              {/* Gmail App Header */}
              <div className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-4 shrink-0 z-20">
                <div className="flex items-center gap-4">
                  <RiArrowLeftLine className="w-5 h-5 text-gray-600" />
                </div>
                <div className="flex items-center gap-5">
                  <RiArchiveLine className="w-5 h-5 text-gray-600" />
                  <RiDeleteBinLine className="w-5 h-5 text-gray-600" />
                  <RiMailLine className="w-5 h-5 text-gray-600" />
                  <RiMore2Line className="w-5 h-5 text-gray-600" />
                </div>
              </div>

              {/* Email Meta Area (Gmail Style) */}
              <div className="bg-white px-4 py-3 shrink-0 z-10">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold text-gray-900 leading-tight flex-1">
                    {renderedSubject || '(No Subject)'}
                  </h2>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="bg-gray-100 text-[9px] font-medium text-gray-600 px-1.5 py-0.5 rounded">Inbox</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-base shrink-0">
                    C
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-900 truncate">CloudSpak</span>
                      <span className="text-[10px] text-gray-500">9:41 AM</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-gray-600 truncate">to me</span>
                      <RiArrowDownSLine className="w-3 h-3 text-gray-400" />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <RiShareForwardLine className="w-4 h-4 text-gray-600" />
                    <RiMore2Line className="w-4 h-4 text-gray-600" />
                  </div>
                </div>
              </div>

              {/* Scrollable Email Content */}
              <div className="flex-1 min-h-0 bg-[#f4f7f9] relative px-4 overflow-y-auto scrollbar-hide">
                <TemplatePreview
                  subject={renderedSubject}
                  htmlContent={htmlTemplate}
                />
              </div>

              {/* Gmail Footer Actions */}
              <div className="p-4 bg-white border-t border-gray-100 flex gap-3 shrink-0">
                <button className="flex-1 h-9 border border-gray-300 rounded-full flex items-center justify-center gap-2 text-xs font-medium text-gray-700">
                  <RiReplyLine className="w-4 h-4" />
                  Reply
                </button>
                <button className="flex-1 h-9 border border-gray-300 rounded-full flex items-center justify-center gap-2 text-xs font-medium text-gray-700">
                  <RiReplyAllLine className="w-4 h-4" />
                  Reply all
                </button>
              </div>

              {/* iOS Bottom Indicator */}
              <div className="h-6 bg-white flex items-center justify-center shrink-0">
                <div className="w-20 h-1 bg-black/10 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </main>

      <TestEmailModal
        isOpen={testEmailOpen}
        onClose={() => setTestEmailOpen(false)}
        templateType={selectedType}
        projectId={activeProject?.id || ''}
        onSend={handleTestEmail}
        isLoading={testEmailLoading}
      />
    </div>
  )
}