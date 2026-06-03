'use client'

import { useEffect } from 'react'

interface MajorTriggerProps {
  src: string
  alt: string
}

export default function MajorTrigger({ src, alt }: MajorTriggerProps) {
  useEffect(() => {
    const handleClick = () => {
      const header = document.querySelector('.major-header')
      if (header) {
        const isExpanded = header.getAttribute('data-menu-expanded') === 'true'
        header.setAttribute('data-menu-expanded', isExpanded ? 'false' : 'true')
      }
    }

    const triggerImg = document.querySelector('img.major-trigger')
    if (triggerImg) {
      triggerImg.addEventListener('click', handleClick)
      return () => triggerImg.removeEventListener('click', handleClick)
    }
  }, [])

  return (
    <img 
      className='major-trigger'
      src={src} 
      alt={alt}
      style={{ cursor: 'pointer' }}
    />
  )
}