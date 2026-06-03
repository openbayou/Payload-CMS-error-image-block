'use client'

import React, { useState } from 'react'
import SocialMenu from '../templates/nav'

interface HeaderProps {
  siteName?: string;
  logoUrl?: string | null;
  headerMenuItems?: any[];
}

export default function Header({ siteName, logoUrl, headerMenuItems = [] }: HeaderProps) {
  
  return (
<header 
      className='header overflow'>
      <div className='header-contain contain'>
        <>
          {logoUrl && (
            <a href='/'><img className='img-logo' src={logoUrl} alt={siteName || 'Logo'} /></a>
          )}
        </>      
        {/* Social Media Menu with Dynamic URLs and Images */}
        <SocialMenu headerMenuItems={headerMenuItems} />
      </div>
    </header>
  )
}