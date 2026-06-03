'use client'

import React, { useState } from 'react'
import SocialMenu from '../templates/nav'

interface HeaderProps {
  siteName?: string;
  logoUrl?: string | null;
  headerMenuItems?: any[];
}

export default function Header({ siteName, logoUrl, headerMenuItems = [] }: HeaderProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  // Function to toggle header height
  const toggleHeader = () => {
    setIsExpanded(!isExpanded)
  }

  // Add event listener to img.major-trigger
  React.useEffect(() => {
    const triggerImg = document.querySelector('img.major-trigger')
    
    if (triggerImg) {
      triggerImg.addEventListener('click', toggleHeader)
      
      // Cleanup
      return () => {
        triggerImg.removeEventListener('click', toggleHeader)
      }
    }
  }, [])

  return (
<header className='header overflow major-header' data-menu-expanded="false">
      <div className='header-contain contain'>       
        {/* Social Media Menu with Dynamic URLs and Images */}
        <SocialMenu headerMenuItems={headerMenuItems} />
      </div>
    </header>
  )
}