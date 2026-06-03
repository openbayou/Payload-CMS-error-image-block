// app/(openbayou)/BodyWrapper.tsx
'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

export default function BodyWrapper() {
  const pathname = usePathname()
  
  useEffect(() => {
    const getBodyClassName = (path: string): string => {
      // Check more specific path first
      if (path.includes('/post/main-topic/')) {
        return 'major'
      }
      if (path.includes('/post/')) {
        return 'post'
      }
      if (path.includes('/gallery/')) {
        return 'gallery'
      }
      return 'home'
    }
    
    const className = getBodyClassName(pathname)
    document.body.className = className
  }, [pathname])
  
  return null
}