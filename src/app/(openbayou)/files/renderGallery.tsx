// /app/(openbayou)/utils/renderGallery.tsx
'use client'

import { useState } from 'react'

interface GalleryImage {
  id: string
  url: string
  alt: string
  width?: number
  height?: number
  filename?: string
  description?: string
  credit?: string
}

interface GalleryCarouselProps {
  images: GalleryImage[]
  showControls?: boolean
}

function GalleryCarousel({ 
  images,
  showControls = true
}: GalleryCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)
  const [mouseStart, setMouseStart] = useState<number | null>(null)
  const [mouseEnd, setMouseEnd] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  // Minimum swipe distance (in pixels)
  const minSwipeDistance = 50

  const goToNext = () => {
    if (currentIndex < images.length - 1) {
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
    }
  }

  // Touch handlers
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null)
    setTouchStart(e.targetTouches[0].clientX)
  }

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return
    
    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > minSwipeDistance
    const isRightSwipe = distance < -minSwipeDistance

    if (isLeftSwipe) {
      goToNext()
    }
    if (isRightSwipe) {
      goToPrevious()
    }
  }

  // Mouse handlers
  const onMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setMouseEnd(null)
    setMouseStart(e.clientX)
  }

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    setMouseEnd(e.clientX)
  }

  const onMouseUp = () => {
    if (!isDragging) return
    setIsDragging(false)
    
    if (!mouseStart || !mouseEnd) return
    
    const distance = mouseStart - mouseEnd
    const isLeftSwipe = distance > minSwipeDistance
    const isRightSwipe = distance < -minSwipeDistance

    if (isLeftSwipe) {
      goToNext()
    }
    if (isRightSwipe) {
      goToPrevious()
    }
  }

  const onMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false)
    }
  }

  if (images.length === 0) return null

  const currentImage = images[currentIndex]
  const isAtStart = currentIndex === 0
  const isAtEnd = currentIndex === images.length - 1

  return (
    <div className="gallery-carousel">
      {/* Main Image */}
      <div 
        className="carousel-main relative"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
      >
        {/* Navigation Arrows */}
        {showControls && images.length > 1 && (
          <>
            {!isAtStart && (
              <button
                onClick={goToPrevious}
                className="carousel-btn carousel-btn-prev absolute"
                aria-label="Previous image"
              >
                <svg className="carousel-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <div className="carousel-image-wrapper">
              <img
                src={currentImage.url}
                alt={currentImage.alt || 'Gallery image'}
                className="carousel-image"
                loading={currentIndex === 0 ? 'eager' : 'lazy'}
                draggable={false}
              />
            </div>
            {!isAtEnd && (
              <button
                onClick={goToNext}
                className="carousel-btn carousel-btn-next absolute"
                aria-label="Next image"
              >
                <svg className="carousel-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </>
        )}
      </div>

      {/* Image Metadata */}
      {(currentImage.description || currentImage.credit) && (
        <div className="carousel-metadata single-img-desc">
          {currentImage.description && currentImage.description}
          {currentImage.credit && ` - Photo credit: ${currentImage.credit}`}
        </div>
      )}
    </div>
  )
}

export default GalleryCarousel
export { GalleryCarousel }