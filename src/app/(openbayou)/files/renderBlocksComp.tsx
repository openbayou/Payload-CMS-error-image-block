'use client'

// src/app/(openbayou)/files/renderBlocksComp.tsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import Image from 'next/image';

// Import images at the top of your component file
import playButton from '../img/play_button.png';
import pauseButton from '../img/pause_button.png';
import forwardButton from '../img/forward_button_num_74.png';
import rewindButton from '../img/rewind_button_num_74.png';
import volumeButton from '../img/volume_button.png';
import volumeMuteButton from '../img/volume_mute_button.png'

// Helper function to get media URL
export function getMediaUrl(media: any): string {
  if (typeof media === 'string') {
    return `/api/media/file/${media}`;
  }
  if (media?.url) {
    return media.url;
  }
  if (media?.filename) {
    return `/media/${media.filename}`;
  }
  return '';
}

// ImageBlock Component
export function ImageBlock({ fields }: { fields: any }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  
interface ImageData {
  url?: string;
  alt?: string;
  description?: string;
  credit?: string;
  sizes?: {
    'first-img-media'?: { url: string };
    thumbnail?: { url: string };
  };
}

const images: ImageData[] = [];
  
  // Parse the numberImages field
  const numberImagesValue = fields.numberImages;
  let numImages = 1;
  
  if (numberImagesValue && typeof numberImagesValue === 'string') {
    const match = numberImagesValue.match(/\d+/);
    if (match) {
      numImages = parseInt(match[0], 10);
    }
  } else if (typeof numberImagesValue === 'number') {
    numImages = numberImagesValue;
  }
  
  // Collect images
  for (let i = 1; i <= numImages; i++) {
    const imageKey = `Image${String(i).padStart(2, '0')}`;
    const imageField = fields[imageKey];
    
    if (imageField && typeof imageField === 'object') {
      images.push(imageField);
    }
  }
  
  if (images.length === 0) {
    return null;
  }
  
  const useCarousel = images.length >= 5;
  const isMulti = images.length > 1 && !useCarousel;
  
  // Preload adjacent images for carousel and multi-image galleries
useEffect(() => {
  if (useCarousel || isMulti) {
    // Preload next image
    if (selectedIndex < images.length - 1) {
      const nextImageUrl = images[selectedIndex + 1].sizes?.['first-img-media']?.url || images[selectedIndex + 1].url;
      if (nextImageUrl) {
        const nextImage = new window.Image();
        nextImage.src = nextImageUrl;
      }
    }
    
    // Preload previous image
    if (selectedIndex > 0) {
      const prevImageUrl = images[selectedIndex - 1].sizes?.['first-img-media']?.url || images[selectedIndex - 1].url;
      if (prevImageUrl) {
        const prevImage = new window.Image();
        prevImage.src = prevImageUrl;
      }
    }
  }
}, [selectedIndex, images, useCarousel, isMulti]);
  
  const handlePrevious = () => {
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };
  
  const handleNext = () => {
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };
  
  // Touch/Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };
  
  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50; // Minimum distance for a swipe
    
    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0) {
        // Swiped left - go to next (only if not on last image)
        if (selectedIndex < images.length - 1) {
          handleNext();
        }
      } else {
        // Swiped right - go to previous (only if not on first image)
        if (selectedIndex > 0) {
          handlePrevious();
        }
      }
    }
    
    // Reset values
    touchStartX.current = 0;
    touchEndX.current = 0;
  };
  
  // Mouse drag handlers for desktop browsers
  const mouseStartX = useRef<number>(0);
  const mouseEndX = useRef<number>(0);
  const isDragging = useRef<boolean>(false);
  
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    mouseStartX.current = e.clientX;
  };
  
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    mouseEndX.current = e.clientX;
  };
  
  const handleMouseUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    
    if (!mouseStartX.current || !mouseEndX.current) return;
    
    const distance = mouseStartX.current - mouseEndX.current;
    const minSwipeDistance = 50;
    
    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0) {
        // Dragged left - go to next (only if not on last image)
        if (selectedIndex < images.length - 1) {
          handleNext();
        }
      } else {
        // Dragged right - go to previous (only if not on first image)
        if (selectedIndex > 0) {
          handlePrevious();
        }
      }
    }
    
    mouseStartX.current = 0;
    mouseEndX.current = 0;
  };
  
  const handleMouseLeave = () => {
    isDragging.current = false;
    mouseStartX.current = 0;
    mouseEndX.current = 0;
  };
  
  if (useCarousel) {
    const isFirstImage = selectedIndex === 0;
    const isLastImage = selectedIndex === images.length - 1;
    
    return (
      <div 
        ref={containerRef}
        className={`image-block carousel relative ${fields.img_full ? 'full-width' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        style={{ touchAction: 'pan-y', userSelect: 'none', overflow: 'hidden' }}
      >
          {!isFirstImage && (
            <div className='gallery-prev absolute'>
            <div
              className="carousel-button prev"
              onClick={handlePrevious}
              aria-label="Previous image"
            >
              ‹
            </div>
            </div>
          )}
          
          <div 
            className="images"
            style={{
              display: 'flex',
              transform: `translateX(-${selectedIndex * 100}%)`,
              transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            {images.map((image, idx) => (
              <div 
                key={idx} 
                className="image-item"
                style={{
                  minWidth: '100%',
                  flex: '0 0 100%'
                }}
              >
                <img
                  src={image.sizes?.['first-img-media']?.url || image.url}
                  alt={image?.alt || ''}
                  loading="lazy"
                  draggable="false"
                />
                {(image?.description || image?.credit) && (
                  <div className="image-caption">
                    {image?.description && `${image.description}  — `}
                    {image?.credit && `Image credit: ${image.credit}`}
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {!isLastImage && (
            <div className='gallery-next absolute'>
              <div
                className="carousel-button next"
                onClick={handleNext}
                aria-label="Next image"
              >
                ›
              </div>
            </div>
          )}
        </div>
    );
  }
  
  if (isMulti) {
    return (
      <div className={`image-block overflow ${fields.img_full ? 'full-width' : ''}`}>
        <div className="images">
          {images.map((image, idx) => (
            <div 
              key={idx} 
              className={`image-item ${idx === selectedIndex ? 'visible' : 'hidden'}`}
            >
              <img
                src={image.sizes?.['first-img-media']?.url || image.url}
                alt={image?.alt || ''}
                loading="lazy"
              />
              {(image?.description || image?.credit) && (
                <div className="image-caption">
                  {image?.description && `${image.description}  — `}
                  {image?.credit && `Image credit: ${image.credit}`}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="thumbnails">
          {images.map((image, idx) => (
            <div 
              key={`thumb-${idx}`} 
              className={`thumbnail-item ${idx === selectedIndex ? 'selected' : 'not-selected'}`}
              onClick={() => setSelectedIndex(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setSelectedIndex(idx);
                }
              }}
              style={{ cursor: 'pointer' }}
            >
              <img
                src={image.sizes?.thumbnail?.url || image.sizes?.['first-img-media']?.url || image.url}
                alt={image?.alt || `Thumbnail ${idx + 1}`}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }
  
  // Single image - no preloading needed
  return (
    <div className={`image-block ${fields.img_full ? 'full-width' : ''}`}>
      {images.map((image, idx) => (
        <div key={idx} className="image-item">
          <img
            src={image.sizes?.['first-img-media']?.url || image.url}
            alt={image?.alt || ''}
            loading="lazy"
          />
          {(image?.description || image?.credit) && (
            <div className="image-caption">
              {image?.description && `${image.description}  — `}
              {image?.credit && `Image credit: ${image.credit}`}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Add this AudioBlock component to your blocksLexical.tsx file
function getAudioType(url: string) {
  const cleanUrl = url.split('?')[0].toLowerCase();
  if (cleanUrl.endsWith('.mp3')) return 'audio/mpeg';
  if (cleanUrl.endsWith('.wav')) return 'audio/wav';
  if (cleanUrl.endsWith('.ogg')) return 'audio/ogg';
  if (cleanUrl.endsWith('.m4a')) return 'audio/mp4';
  if (cleanUrl.endsWith('.flac')) return 'audio/flac';
  return 'audio/mpeg';
}

function rewritePayloadUrl(url: string): string {
  if (url.startsWith('/api/media/file/')) {
    const encoded = url.replace('/api/media/file/', '');
    const decoded = decodeURIComponent(encoded);
    return `/api/audio/${decoded}`;
  }
  return url;
}

function resolveAudioSource(fields: any) {
  const audioSelect = fields?.audio_select;

  if (audioSelect === 'audio_external' && fields?.audio_url) {
    return { url: fields.audio_url, type: getAudioType(fields.audio_url) };
  }

  if (fields?.audio?.url) {
    const url = rewritePayloadUrl(fields.audio.url);
    return { url, type: fields.audio?.mimeType || getAudioType(url) };
  }

  if (fields?.audio?.filename) {
    const url = `/api/audio/${fields.audio.filename}`;
    return { url, type: fields.audio?.mimeType || getAudioType(url) };
  }

  if (typeof fields?.audio === 'string' && fields.audio) {
    return { url: `/api/audio/${fields.audio}`, type: 'audio/mpeg' };
  }

  if (fields?.audio_url) {
    return { url: fields.audio_url, type: getAudioType(fields.audio_url) };
  }

  return null;
}

export function AudioBlock({ fields }: { fields: any }) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);

  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);

  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

  const audioSource = useMemo(() => resolveAudioSource(fields), [
    fields?.audio_select,
    fields?.audio_url,
    fields?.audio?.url,
    fields?.audio?.filename,
    fields?.audio,
  ]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioSource?.url) return;

    audio.volume = volumeRef.current;
    audio.muted = isMutedRef.current;

    const handleLoadedMetadata = () => {
      if (!isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
      setIsReady(true);
    };

    const handleLoadedData = () => setIsReady(true);
    const handleCanPlay = () => setIsReady(true);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);

    const handleProgress = () => {
      try {
        if (
          audio.buffered.length > 0 &&
          !isNaN(audio.duration) &&
          isFinite(audio.duration)
        ) {
          setBuffered(audio.buffered.end(audio.buffered.length - 1));
        }
      } catch {
        // ignore buffered errors
      }
    };

    const handleDurationChange = () => {
      if (!isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
    };

    const handleVolumeChangeEvent = () => {
      setVolume(audio.volume);
      setIsMuted(audio.muted || audio.volume === 0);
    };

    const handleError = () => {
      console.error('Audio failed to load:', {
        src: audio.currentSrc || audioSource.url,
        networkState: audio.networkState,
        readyState: audio.readyState,
        error: audio.error,
      });
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('loadeddata', handleLoadedData);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('progress', handleProgress);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('volumechange', handleVolumeChangeEvent);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('loadeddata', handleLoadedData);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('progress', handleProgress);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('volumechange', handleVolumeChangeEvent);
      audio.removeEventListener('error', handleError);
    };
  }, [audioSource?.url]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch (error) {
      console.error('Audio playback error:', error);
    }
  };

  const rewind = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, audio.currentTime - 10);
  };

  const fastForward = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const safeDuration =
      !isNaN(audio.duration) && isFinite(audio.duration)
        ? audio.duration
        : duration;
    audio.currentTime = Math.min(safeDuration || 0, audio.currentTime + 10);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = parseFloat(e.target.value);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    setIsMuted(newVolume <= 0);
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      if (volume === 0) setVolume(0.5);
    } else {
      setIsMuted(true);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return '0:00';
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!audioSource?.url) {
    return (
      <div className="audio-block relative">
        <div className="audio-player-wrapper">
          <div className="audio-player">
            <p>No audio source found.</p>
          </div>
        </div>
      </div>
    );
  }

  const safeDuration = duration > 0 ? duration : 0;
  const bufferedPercentage =
    safeDuration > 0 ? Math.min((buffered / safeDuration) * 100, 100) : 0;
  const playedPercentage =
    safeDuration > 0 ? Math.min((currentTime / safeDuration) * 100, 100) : 0;

  return (
    <div className="audio-block relative">
      <audio ref={audioRef} preload="auto" src={audioSource.url}>
        Your browser does not support the audio element.
      </audio>

      <div className="audio-player-wrapper">
        <div className="audio-player">
          <div className="audio-controls">
            <button
              onClick={rewind}
              className="control-btn"
              aria-label="Rewind 10 seconds"
              type="button"
            >
              <Image src={rewindButton} alt="Rewind" width={30} height={27} />
            </button>

            <button
              onClick={togglePlayPause}
              className="control-btn play-pause"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              type="button"
            >
              <Image
                src={isPlaying ? pauseButton : playButton}
                alt={isPlaying ? 'Pause' : 'Play'}
                width={74}
                height={74}
              />
            </button>

            <button
              onClick={fastForward}
              className="control-btn"
              aria-label="Fast forward 10 seconds"
              type="button"
            >
              <Image src={forwardButton} alt="Fast Forward" width={30} height={27} />
            </button>
          </div>

          <div className="progress-container">
            <div className="progress-wrapper">
              <div className="buffered-bar" style={{ width: `${bufferedPercentage}%` }} />
              <div className="played-bar" style={{ width: `${playedPercentage}%` }} />
              <input
                type="range"
                min="0"
                max={safeDuration}
                step="0.01"
                value={currentTime}
                onChange={handleSeek}
                className="progress-bar"
                aria-label="Audio progress"
                disabled={safeDuration === 0}
              />
            </div>
            <span className="time-display time-display-left">{formatTime(currentTime)}</span>
            <span className="time-display time-display-right">{formatTime(safeDuration)}</span>
          </div>
        </div>

        <div className="volume-controls overflow">
          <div
            className="volume-wrapper"
            onMouseEnter={() => setShowVolumeSlider(true)}
            onMouseLeave={() => setShowVolumeSlider(false)}
          >
            {showVolumeSlider && (
              <div className="volume-slider-container">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeSliderChange}
                  className="volume-slider vertical"
                  aria-label="Volume control"
                />
              </div>
            )}
            <button
              onClick={toggleMute}
              className="volume-btn absolute"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              type="button"
            >
              <Image
                src={isMuted || volume === 0 ? volumeMuteButton : volumeButton}
                alt={isMuted ? 'Unmute' : 'Mute'}
                width={30}
                height={30}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Add this to your blocksLexical.tsx file
export function BeforeAfterBlock({ fields }: { fields: any }) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    
    // Clamp between 0 and 100
    setSliderPosition(Math.max(0, Math.min(100, percentage)));
  };

  const handleMouseDown = () => setIsDragging(true);
  
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      handleMove(e.clientX);
    }
  };

  const handleTouchStart = () => setIsDragging(true);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = () => setIsDragging(false);

  useEffect(() => {
    const handleGlobalMouseUp = () => setIsDragging(false);
    const handleGlobalTouchEnd = () => setIsDragging(false);
    
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchend', handleGlobalTouchEnd);
    window.addEventListener('touchcancel', handleGlobalTouchEnd);
    
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
    };
  }, []);

  // Helper function to get the correct image URL
  const getImageUrl = (imageField: any) => {
    if (!imageField) return '';
    
    // Check for first-img-media size
    if (imageField.sizes?.['first-img-media']?.url) {
      return imageField.sizes['first-img-media'].url;
    }
    
    // Fallback to full image URL
    if (typeof imageField === 'string') {
      return getMediaUrl(imageField);
    }
    
    return getMediaUrl(imageField);
  };

  // Get image data
  const beforeImage = fields.ImageBefore;
  const afterImage = fields.ImageAfter;
  
  // Check if we have any captions to display
  const hasBeforeCaption = beforeImage?.description || beforeImage?.credit;
  const hasAfterCaption = afterImage?.description || afterImage?.credit;
  const showCaptions = hasBeforeCaption || hasAfterCaption;

  return (
    <div className="before-after-block">
      <div 
        ref={containerRef}
        className="before-after-container"
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* After image (background) */}
        <div className="after-img">
          <img 
            src={getImageUrl(afterImage)} 
            alt={afterImage?.alt || 'After'} 
            draggable={false}
          />
        </div>

        {/* Before image (clipped overlay) */}
        <div className='before-img'
          style={{ 
            clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`
          }}
        >
          <img 
            src={getImageUrl(beforeImage)} 
            alt={beforeImage?.alt || 'Before'} 
            draggable={false}
          />
        </div>

        {/* Slider handle */}
        <div className='img-slider'
          style={{
            left: `${sliderPosition}%`,
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          {/* Handle grip */}
          <div className='thumb'>
            <div className="right-icon-slider"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 20" width="8" height="20"><path fillRule="evenodd" d="m0 0 8 10-8 10z"></path></svg></div>
            <div className="left-icon-slider"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 20" width="8" height="20"><path fillRule="evenodd" d="m0 0 8 10-8 10z"></path></svg></div>
          </div>
        </div>
      </div>

      {/* Image captions */}
      {showCaptions && (
        <div className="image-captions">
          {hasBeforeCaption && (
            <div className="before-caption">
              BEFORE IMAGE: {beforeImage?.description && `${beforeImage.description}`}
              {beforeImage?.description && beforeImage?.credit && ' — '}
              {beforeImage?.credit && `Image credit: ${beforeImage.credit}`}
            </div>
          )}
          {hasAfterCaption && (
            <div className="after-caption">
              AFTER IMAGE: {afterImage?.description && `${afterImage.description}`}
              {afterImage?.description && afterImage?.credit && ' — '}
              {afterImage?.credit && `Image credit: ${afterImage.credit}`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function VideoBlock({ fields }: { fields: any }) {
  const provider = fields.video_provider;
 
  // ── YouTube ──────────────────────────────────────────────────────────────
  if (provider === 'provider_youtube' && fields.youtube_embed) {
    const srcMatch = fields.youtube_embed.match(/src="([^"]+)"/);
    if (srcMatch) {
      let src = srcMatch[1].replace(/&/, '?');
      let wrapperClass = 'iframe-wrapper relative';
      if (fields.youtube_short) wrapperClass = 'iframe-wrapper-short relative';
      else if (fields.youtube_sd) wrapperClass = 'iframe-wrapper-sd relative';
 
      return (
        <div className="video-block youtube">
          <div className={wrapperClass}>
            <iframe
              width="480"
              height="270"
              src={src}
              frameBorder="0"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      );
    }
  }
 
  // ── Twitch ────────────────────────────────────────────────────────────────
  if (provider === 'provider_twitch' && fields.twitch_embed) {
    return (
      <div className="video-block twitch">
        <div
          className="iframe-wrapper relative"
          dangerouslySetInnerHTML={{ __html: fields.twitch_embed }}
        />
      </div>
    );
  }
 
  // ── Self-hosted — custom player ───────────────────────────────────────────
  if (provider === 'provider_self_host' && fields['video-self-host']) {
    return <SelfHostedVideoPlayer fields={fields} />;
  }
 
  // ── Other embed ───────────────────────────────────────────────────────────
  if (provider === 'provider_other' && fields.other_embed) {
    return (
      <div
        className="video-block other"
        dangerouslySetInnerHTML={{ __html: fields.other_embed }}
      />
    );
  }
 
  return null;
}
 
// ─── SelfHostedVideoPlayer ────────────────────────────────────────────────────
 
function SelfHostedVideoPlayer({ fields }: { fields: any }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
 
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
 
  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);
 
  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);
 
  const videoUrl = useMemo(() => {
    const video = fields['video-self-host'];
    return getMediaUrl(video);
  }, [fields['video-self-host']]); // eslint-disable-line react-hooks/exhaustive-deps
 
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    if (!video.src.endsWith(videoUrl) && video.src !== videoUrl) {
      video.src = videoUrl;
      video.load();
    }
  }, [videoUrl]);
 
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
 
    video.volume = volumeRef.current;
    video.muted = isMutedRef.current;
 
    const onLoadedMetadata = () => {
      if (!isNaN(video.duration) && isFinite(video.duration)) {
        setDuration(video.duration);
      }
      setIsReady(true);
    };
    const onCanPlay = () => setIsReady(true);
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onProgress = () => {
      try {
        if (video.buffered.length > 0 && !isNaN(video.duration) && isFinite(video.duration)) {
          setBuffered(video.buffered.end(video.buffered.length - 1));
        }
      } catch { /* ignore */ }
    };
    const onDurationChange = () => {
      if (!isNaN(video.duration) && isFinite(video.duration)) setDuration(video.duration);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      video.currentTime = 0;
    };
    const onVolumeChange = () => {
      setVolume(video.volume);
      setIsMuted(video.muted || video.volume === 0);
    };
    const onError = () =>
      console.error('Video failed to load:', {
        src: video.currentSrc || videoUrl,
        networkState: video.networkState,
        readyState: video.readyState,
        error: video.error,
      });
 
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('progress', onProgress);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('error', onError);
 
    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('volumechange', onVolumeChange);
      video.removeEventListener('error', onError);
    };
  }, [videoUrl]);
 
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);
 
  useEffect(() => {
    const onFullscreenChange = () =>
      setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);
 
  const togglePlayPause = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (video.paused) await video.play();
      else video.pause();
    } catch (err) {
      console.error('Video playback error:', err);
    }
  };
 
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const newTime = parseFloat(e.target.value);
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };
 
  const handleVolumeSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    setIsMuted(newVolume <= 0);
  };
 
  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      if (volume === 0) setVolume(0.5);
    } else {
      setIsMuted(true);
    }
  };
 
  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!document.fullscreenElement) {
      video.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen();
    }
  };
 
  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return '0:00';
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };
 
  if (!videoUrl) {
    return (
      <div className="video-block self-hosted">
        <p>No video source found.</p>
      </div>
    );
  }
 
  const safeDuration = duration > 0 ? duration : 0;
  const bufferedPercentage =
    safeDuration > 0 ? Math.min((buffered / safeDuration) * 100, 100) : 0;
  const playedPercentage =
    safeDuration > 0 ? Math.min((currentTime / safeDuration) * 100, 100) : 0;
 
  return (
    <div
      className={`video-block relative self-hosted${isFullscreen ? ' fullscreen' : ''}`}
      ref={containerRef}
    >
      <div className="video-player-wrapper relative">
        <video
          ref={videoRef}
          preload="auto"
          onClick={togglePlayPause}
          controls={isFullscreen}
        />
        {!isPlaying && !isFullscreen && (
          <div
            className="center-control"
            style={{ pointerEvents: isPlaying ? 'none' : 'auto' }}
          >
            <div className="center-control-contain" />
          </div>
        )}
      </div>
 
      {!isFullscreen && (
        <div className="video-controls relative">
          <div className="progress-wrapper">
            <div className="buffered-bar" style={{ width: `${bufferedPercentage}%` }} />
            <div className="played-bar" style={{ width: `${playedPercentage}%` }} />
            <input
              type="range"
              min="0"
              max={safeDuration}
              step="0.01"
              value={currentTime}
              onChange={handleSeek}
              className="progress-bar"
              aria-label="Video progress"
              disabled={safeDuration === 0}
            />
          </div>
 
          <div className="audio-controls">
            <span className="time-display time-display-left">{formatTime(currentTime)}</span>

            <div className='center-contain'>
              <button
                onClick={toggleFullscreen}
                className="control-btn fullscreen-btn"
                aria-label="Enter fullscreen"
                type="button"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              </button>
              <button
                onClick={togglePlayPause}
                className="control-btn play-pause"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                type="button"
              >
                {isPlaying ? (
                  <svg className="pause" xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                ) : (
                  <svg className="play" xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5,3 19,12 5,21" />
                  </svg>
                )}
              </button>
              <div
                className="volume-controls volume-group"
                onMouseEnter={() => setShowVolumeSlider(true)}
                onMouseLeave={() => setShowVolumeSlider(false)}
              >
                <button
                  onClick={toggleMute}
                  className="volume-btn"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  type="button"
                >
                  {isMuted || volume === 0 ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width={30} height={30} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M13 3.586 6.707 9H3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3.707L13 20.414V3.586ZM3.293 3.293a1 1 0 0 1 1.414 0L21 19.586a1 1 0 0 1-1.414 1.414L3.293 4.707a1 1 0 0 1 0-1.414Z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width={30} height={30} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M13 3.586 6.707 9H3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3.707L13 20.414V3.586Z" />
                      <path d="M15.5 8.5a1 1 0 0 1 1.414 0A6.978 6.978 0 0 1 19 13a6.978 6.978 0 0 1-2.086 4.914 1 1 0 1 1-1.414-1.414A4.985 4.985 0 0 0 17 13a4.985 4.985 0 0 0-1.5-3.586 1 1 0 0 1 0-1.414Z" />
                      <path d="M17.828 5.172a1 1 0 0 1 1.414 0A10.948 10.948 0 0 1 22 13a10.948 10.948 0 0 1-2.758 7.314 1 1 0 0 1-1.484-1.342A8.95 8.95 0 0 0 20 13a8.95 8.95 0 0 0-2.172-5.828 1 1 0 0 1 0-1.414Z" />
                    </svg>
                  )}
                </button>
                <span className="volume-range-span">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeSliderChange}
                    className="volume-slider horizontal"
                    aria-label="Volume control"
                  />
                </span>
              </div>
            </div>

            <span className="time-display time-display-right">{formatTime(safeDuration)}</span>
          </div>
        </div>
      )}
    </div>
  );
}