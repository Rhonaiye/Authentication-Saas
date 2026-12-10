/**
 * Variable Reference Component
 * Shows all available variables for the current template type
 */

'use client'

import React from 'react'
import { Code2, Copy, Check } from 'lucide-react'
import { EmailTemplateType, TEMPLATE_VARIABLES } from './constants'

interface VariableReferenceProps {
  templateType: EmailTemplateType
}

export const VariableReference: React.FC<VariableReferenceProps> = ({ templateType }) => {
  const [copiedVar, setCopiedVar] = React.useState<string | null>(null)
  const variables = TEMPLATE_VARIABLES[templateType]

  const copyToClipboard = (variable: string) => {
    navigator.clipboard.writeText(variable)
    setCopiedVar(variable)
    setTimeout(() => setCopiedVar(null), 2000)
  }

  return (
    <div className="p-4 space-y-2">
      <div className="space-y-1.5 overflow-y-auto">
        {variables.available.map((variable) => {
          const varName = variable.replace(/\{\{|\}\}/g, '')
          const example = variables.examples[varName] || ''

          return (
            <div
              key={variable}
              className="flex items-start justify-between gap-1 p-2 bg-white/5 rounded border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <button
                  onClick={() => copyToClipboard(variable)}
                  className="font-mono text-xs text-blue-400 hover:text-blue-300 text-left break-all transition-colors"
                >
                  {variable}
                </button>
                {example && (
                  <p className="text-xs text-white/40 mt-0.5 break-all">
                    Ex: <span className="text-white/60 font-mono">{example}</span>
                  </p>
                )}
              </div>
              <button
                onClick={() => copyToClipboard(variable)}
                className="flex-shrink-0 p-1 hover:bg-white/10 rounded transition-colors"
                title="Copy"
              >
                {copiedVar === variable ? (
                  <Check className="w-3.5 h-3.5 text-green-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-white/40 hover:text-white/60" />
                )}
              </button>
            </div>
          )
        })}
      </div>

      <p className="text-xs text-white/40 mt-2 pt-2 border-t border-white/10">
        ✨ Click to copy variable to template
      </p>
    </div>
  )
}
