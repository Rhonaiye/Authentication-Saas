/**
 * Template Preview Component
 * Shows a live preview of how the email will look using an iframe
 */

'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Eye, AlertCircle, Loader2 } from 'lucide-react'

interface TemplatePreviewProps {
  subject: string
  htmlContent: string
  error?: string
}

export const TemplatePreview: React.FC<TemplatePreviewProps> = ({ subject, htmlContent, error }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [iframeHeight, setIframeHeight] = useState<number>(500)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!iframeRef.current || !htmlContent.trim()) {
      setLoading(false)
      return
    }

    const iframe = iframeRef.current
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    setLoading(true)

    // Very aggressive reset + responsive forcing for email templates
    const fullHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <meta http-equiv="X-UA-Compatible" content="IE=edge" />
        <title>Email Preview</title>
        <style type="text/css">
          /* Email client resets + force responsiveness */
          html, body {
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body, table, td, a, div { 
            -webkit-text-size-adjust: 100% !important; 
            -ms-text-size-adjust: 100% !important; 
          }
          table, td { 
            mso-table-lspace: 0pt !important; 
            mso-table-rspace: 0pt !important; 
            border-collapse: collapse !important; 
          }
          img { 
            border: 0 !important; 
            height: auto !important; 
            line-height: 100% !important; 
            outline: none !important; 
            text-decoration: none !important; 
            -ms-interpolation-mode: bicubic !important; 
            max-width: 100% !important; 
            width: auto !important; 
          }
          body { 
            width: 100% !important; 
            background: transparent !important; 
          }
          /* Force container to fit viewport and support sticky footer */
          .email-wrapper {
            display: flex;
            flex-direction: column;
            margin: 0 auto !important;
            max-width: 100% !important;
            width: 100% !important;
            min-height: 100% !important;
          }
          .email-container {
            flex: 1;
            display: flex;
            flex-direction: column;
            max-width: 600px !important;
            width: 100% !important;
            margin: 0 auto !important;
          }
          /* Mobile forcing */
          @media only screen and (max-width: 480px) {
            .email-container {
              width: 100% !important;
              max-width: 100% !important;
            }
            table {
              width: 100% !important;
            }
            td[class*="mobile-full"] {
              width: 100% !important;
              display: block !important;
            }
          }
        </style>
      </head>
      <body style="margin:0;padding:0;background:#ffffff;">
        <div class="email-wrapper">
          <div class="email-container">
            ${htmlContent}
          </div>
        </div>
      </body>
      </html>
    `

    doc.open()
    doc.write(fullHtml)
    doc.close()

    const resize = () => {
      try {
        const body = doc.body
        const htmlEl = doc.documentElement
        const height = Math.max(
          body?.scrollHeight || 400,
          body?.offsetHeight || 400,
          htmlEl?.clientHeight || 400,
          htmlEl?.scrollHeight || 400,
          htmlEl?.offsetHeight || 400
        )
        setIframeHeight(height + 80) // buffer for padding/margins
      } catch (e) {
        console.warn('Iframe resize failed', e)
      }
      setLoading(false)
    }

    // Delay to allow rendering
    const timer = setTimeout(resize, 500)

    // Re-try after a bit more time (some templates load slow)
    const retryTimer = setTimeout(resize, 1500)

    iframe.onload = () => {
      resize()
      clearTimeout(timer)
      clearTimeout(retryTimer)
    }

    return () => {
      clearTimeout(timer)
      clearTimeout(retryTimer)
      iframe.onload = null
    }
  }, [htmlContent])

  return (
    <div className="flex flex-col h-full relative">
      {error ? (
        <div className="flex-1 flex items-center justify-center bg-red-950/30 rounded-lg border border-red-900/40 p-4">
          <div className="text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="text-red-300 font-medium mb-2">Template Error</p>
            <p className="text-red-400/80 text-xs break-words font-mono">{error}</p>
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 bg-white">
          {loading && htmlContent && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/70 z-10">
              <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
            </div>
          )}

          <iframe
            ref={iframeRef}
            title="Email Preview"
            sandbox="allow-same-origin"
            className="w-full h-full border-none bg-white block"
          />

          {!htmlContent && !loading && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-500 pointer-events-none bg-white">
              <p className="text-center text-sm px-6">
                Enter HTML content to see the preview
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}