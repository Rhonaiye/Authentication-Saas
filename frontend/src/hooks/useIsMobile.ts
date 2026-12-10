'use client'

import { useEffect, useState } from 'react'

/**
 * Hook to determine if the viewport is mobile-sized (< 768px)
 * Uses md: breakpoint from Tailwind (768px)
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)

    // Check initial size
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()

    // Listen for resize events
    window.addEventListener('resize', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  // Return false on initial render to avoid hydration mismatch
  if (!mounted) {
    return false
  }

  return isMobile
}
