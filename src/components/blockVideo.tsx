'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useField, useDocumentInfo } from '@payloadcms/ui'
import { Button } from '@payloadcms/ui'

// Shared types and interfaces
interface TokenData {
  access_token: string;
  expires_in: number;
  token_type: string;
  [key: string]: any;
}

interface VideoData {
  id: string;
  user_id: string;
  user_name: string;
  title: string;
  description: string;
  created_at: string;
  published_at: string;
  url: string;
  thumbnail_url: string;
  viewable: string;
  view_count: number;
  language: string;
  type: string;
  duration: string;
  [key: string]: any;
}

interface ClipData {
  id: string;
  url: string;
  embed_url: string;
  title: string;
  creator_name: string;
  created_at: string;
  thumbnail_url: string;
  view_count: number;
  [key: string]: any;
}

interface YouTubeResponse {
  items: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      publishedAt: string;
      channelTitle: string;
    };
    player?: {
      embedHtml: string;
    };
  }>;
}

enum TwitchContentType {
  NONE = 'none',
  VIDEO = 'video',
  CLIP = 'clip'
}

// Declare global YT namespace
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

// Utility functions
const extractVideoId = (url: string): string => {
  if (!url) return ''
  const regex = /https:\/\/(?:www\.)?twitch\.tv\/videos\/(\d+)/
  const match = url.match(regex)
  return match?.[1] || ''
}

const extractClipId = (url: string): string => {
  if (!url) return ''
  const clipRegex = /https:\/\/(?:www\.)?twitch\.tv\/[^\/]+\/clip\/([a-zA-Z0-9_-]+)/
  const match = url.match(clipRegex)
  if (match?.[1]) return match[1]
  
  const altClipRegex = /https:\/\/clips\.twitch\.tv\/([a-zA-Z0-9_-]+)/
  const altMatch = url.match(altClipRegex)
  return altMatch?.[1] || ''
}

const extractYouTubeVideoId = (url: string | undefined): string | null => {
  if (!url) return null
  
  let videoId = null
  
  if (url.includes('youtube.com/watch?v=')) {
    const urlParams = new URLSearchParams(url.split('?')[1])
    videoId = urlParams.get('v')
  } else if (url.includes('youtu.be/')) {
    videoId = url.split('youtu.be/')[1]
    if (videoId?.includes('?')) {
      videoId = videoId.split('?')[0]
    }
  } else if (url.includes('youtube.com/shorts/')) {
    videoId = url.split('youtube.com/shorts/')[1]
    if (videoId?.includes('?')) {
      videoId = videoId.split('?')[0]
    }
  }
  
  return videoId
}

const getCurrentDomain = (): string => {
  if (typeof window !== 'undefined') {
    return window.location.hostname
  }
  return ''
}

const formatVideoEmbedCode = (videoId: string): string => {
  const domain = getCurrentDomain()
  return `<iframe src="https://player.twitch.tv/?video=${videoId}&parent=${domain}" frameborder="0" allowfullscreen="true" scrolling="no" height="378" width="620"></iframe>`
}

const formatClipEmbedCode = (embedUrl: string): string => {
  const domain = getCurrentDomain()
  return `<iframe src="${embedUrl}&parent=${domain}" frameborder="0" allowfullscreen="true" scrolling="no" height="378" width="620"></iframe>`
}

const isSD = (embedHtml: string): boolean => {
  const widthMatch = embedHtml.match(/width="(\d+)"/)
  const heightMatch = embedHtml.match(/height="(\d+)"/)
  
  if (widthMatch && heightMatch) {
    const width = parseInt(widthMatch[1], 10)
    const height = parseInt(heightMatch[1], 10)
    
    if (width && height) {
      const ratio = width / height
      return Math.abs(ratio - 1.33) < 0.1
    }
  }
  
  return false
}

const processEmbedHtml = (embedHtml: string): string => {
  let processed = embedHtml.replace('src="//www.youtube.com', 'src="https://www.youtube.com')
  processed = processed.replace('allow="accelerometer; autoplay; ', 'allow="accelerometer; ')
  processed = processed.replace('allow="autoplay; ', 'allow="')
  processed = processed.replace('; autoplay; ', '; ')
  processed = processed.replace('; autoplay"', '"')
  return processed
}

// Twitch Auth Component
export const TwitchAuth = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [tokenData, setTokenData] = useState<TokenData | null>(null)
  const [videoData, setVideoData] = useState<VideoData | null>(null)
  const [clipData, setClipData] = useState<ClipData | null>(null)
  const [contentId, setContentId] = useState('')
  const [contentType, setContentType] = useState<TwitchContentType>(TwitchContentType.NONE)
  
  const { value: twitchUrl } = useField<string>({ path: 'twitch_url' })
  const { setValue: setTwitchTitle } = useField<string>({ path: 'twitch_title' })
  const { setValue: setTwitchDesc } = useField<string>({ path: 'twitch_desc' })
  const { setValue: setTwitchEmbed } = useField<string>({ path: 'twitch_embed' })

  const generateToken = async () => {
    setIsLoading(true)
    setErrorMessage('')
    
    try {
      const response = await fetch('/api/globals/externalAPI')
      const data = await response.json()
      
      if (!data?.apiSettings?.twitch_api || !data?.apiSettings?.twitch_api_secret) {
        throw new Error('Twitch API credentials are not set')
      }
      
      const tokenResponse = await fetch('https://id.twitch.tv/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: data.apiSettings.twitch_api,
          client_secret: data.apiSettings.twitch_api_secret,
          grant_type: 'client_credentials',
        }),
      })
      
      const newTokenData = await tokenResponse.json() as TokenData
      
      if (!tokenResponse.ok) {
        throw new Error(newTokenData.message || 'Failed to obtain token from Twitch')
      }
      
      setTokenData(newTokenData)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to generate token')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchVideoData = async (accessToken: string, videoId: string) => {
    setIsLoading(true)
    setErrorMessage('')
    setVideoData(null)
    setClipData(null)
    
    try {
      const response = await fetch('/api/globals/externalAPI')
      const data = await response.json()
      
      if (!data?.apiSettings?.twitch_api) {
        throw new Error('Twitch API client ID is not set')
      }
      
      const videoResponse = await fetch(`https://api.twitch.tv/helix/videos?id=${videoId}`, {
        method: 'GET',
        headers: {
          'Client-ID': data.apiSettings.twitch_api,
          'Authorization': `Bearer ${accessToken}`,
        },
      })
      
      const videoDataResponse = await videoResponse.json()
      
      if (!videoResponse.ok) {
        throw new Error(videoDataResponse.message || 'Failed to fetch video data from Twitch')
      }
      
      if (videoDataResponse.data?.length > 0) {
        const fetchedVideoData = videoDataResponse.data[0]
        setVideoData(fetchedVideoData)
        
        if (fetchedVideoData.title) setTwitchTitle(fetchedVideoData.title)
        if (fetchedVideoData.description) setTwitchDesc(fetchedVideoData.description)
        
        const embedCode = formatVideoEmbedCode(videoId)
        setTwitchEmbed(embedCode)
      } else {
        throw new Error('No video data found for the provided ID')
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to fetch video data')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchClipData = async (accessToken: string, clipId: string) => {
    setIsLoading(true)
    setErrorMessage('')
    setVideoData(null)
    setClipData(null)
    
    try {
      const response = await fetch('/api/globals/externalAPI')
      const data = await response.json()
      
      if (!data?.apiSettings?.twitch_api) {
        throw new Error('Twitch API client ID is not set')
      }
      
      const clipResponse = await fetch(`https://api.twitch.tv/helix/clips?id=${clipId}`, {
        method: 'GET',
        headers: {
          'Client-ID': data.apiSettings.twitch_api,
          'Authorization': `Bearer ${accessToken}`,
        },
      })
      
      const clipDataResponse = await clipResponse.json()
      
      if (!clipResponse.ok) {
        throw new Error(clipDataResponse.message || 'Failed to fetch clip data from Twitch')
      }
      
      if (clipDataResponse.data?.length > 0) {
        const fetchedClipData = clipDataResponse.data[0]
        setClipData(fetchedClipData)
        
        if (fetchedClipData.title) setTwitchTitle(fetchedClipData.title)
        setTwitchDesc('')
        
        if (fetchedClipData.embed_url) {
          const embedCode = formatClipEmbedCode(fetchedClipData.embed_url)
          setTwitchEmbed(embedCode)
        }
      } else {
        throw new Error('No clip data found for the provided ID')
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to fetch clip data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!twitchUrl) {
      setContentType(TwitchContentType.NONE)
      setContentId('')
      return
    }
    
    const videoId = extractVideoId(twitchUrl)
    if (videoId) {
      setContentType(TwitchContentType.VIDEO)
      setContentId(videoId)
      generateToken()
      return
    }
    
    const clipId = extractClipId(twitchUrl)
    if (clipId) {
      setContentType(TwitchContentType.CLIP)
      setContentId(clipId)
      generateToken()
      return
    }
    
    setContentType(TwitchContentType.NONE)
    setContentId('')
  }, [twitchUrl])

  useEffect(() => {
    if (tokenData?.access_token && contentId) {
      if (contentType === TwitchContentType.VIDEO) {
        fetchVideoData(tokenData.access_token, contentId)
      } else if (contentType === TwitchContentType.CLIP) {
        fetchClipData(tokenData.access_token, contentId)
      }
    }
  }, [tokenData, contentId, contentType])

  useEffect(() => {
    if (videoData || clipData) {
      const timer = setTimeout(() => {
        setVideoData(null)
        setClipData(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [videoData, clipData])

  return (
    <>
      {isLoading && (
        <p style={{ color: 'var(--theme-text-500)' }}>
          Loading data from Twitch...
        </p>
      )}
      
      {errorMessage && (
        <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>
          Error: {errorMessage}
        </p>
      )}
      
      {(videoData || clipData) && (
        <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>
          ✓ {contentType === TwitchContentType.VIDEO ? 'Video' : 'Clip'} data successfully fetched and fields updated
        </p>
      )}
    </>
  )
}

// YouTube Data Fetcher Component
export const YouTubeDataFetcher = ({ path }: { path: string }) => {
  const field = useField({ path })
  const youtubeUrl = field?.value as string | undefined
  const [videoData, setVideoData] = useState<YouTubeResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [showSuccess, setShowSuccess] = useState<boolean>(false)
  
  const { id } = useDocumentInfo()
  const processedUrls = useRef<Set<string>>(new Set())
  const previousUrlRef = useRef<string | undefined>(undefined)
  const isEditingExistingDoc = Boolean(id)
  const initialLoadRef = useRef<boolean>(false)

  const titleField = useField({ path: 'youtube_title' })
  const embedField = useField({ path: 'youtube_embed' })
  const descriptionField = useField({ path: 'youtube_desc' })
  const shortField = useField({ path: 'youtube_short' })
  const sdField = useField({ path: 'youtube_sd' })

  const updateEmbedWithStartTime = (startTime: number) => {
    if (!embedField?.setValue) return
    
    const currentEmbedValue = String(embedField.value)
    let updatedEmbed = currentEmbedValue
    
    const srcMatch = updatedEmbed.match(/src="([^"]+)"/)
    if (!srcMatch?.[1]) return
    
    let srcUrl = srcMatch[1]
    srcUrl = srcUrl.replace(/[?&]start=\d+/g, '')
    srcUrl += `&start=${startTime}`
    
    updatedEmbed = updatedEmbed.replace(/src="[^"]+"/, `src="${srcUrl}"`)
    embedField.setValue(updatedEmbed)
  }

  const updateEmbedWithEndTime = (endTime: number) => {
    if (!embedField?.setValue) return
    
    const currentEmbedValue = String(embedField.value)
    let updatedEmbed = currentEmbedValue
    
    const srcMatch = updatedEmbed.match(/src="([^"]+)"/)
    if (!srcMatch?.[1]) return
    
    let srcUrl = srcMatch[1]
    srcUrl = srcUrl.replace(/[?&]end=\d+/g, '')
    srcUrl += `&end=${endTime}`
    
    updatedEmbed = updatedEmbed.replace(/src="[^"]+"/, `src="${srcUrl}"`)
    embedField.setValue(updatedEmbed)
  }

  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        const response = await fetch('/api/globals/externalAPI')
        const data = await response.json()
        
        if (data?.apiSettings?.youtube_api) {
          setApiKey(data.apiSettings.youtube_api)
        } else {
          setError('YouTube API key not found in globals')
        }
      } catch (err: any) {
        setError(`Error fetching API key: ${err.message}`)
      }
    }
    
    fetchApiKey()
  }, [])

  useEffect(() => {
    if (youtubeUrl && shortField?.setValue) {
      const isShort = youtubeUrl.includes('youtube.com/shorts/')
      shortField.setValue(isShort)
    }
  }, [youtubeUrl, shortField])

  useEffect(() => {
    if (isEditingExistingDoc && !initialLoadRef.current) {
      initialLoadRef.current = true
      
      if (youtubeUrl) {
        const videoId = extractYouTubeVideoId(youtubeUrl)
        if (videoId) {
          processedUrls.current.add(videoId)
        }
        
        if (shortField?.setValue) {
          const isShort = youtubeUrl.includes('youtube.com/shorts/')
          shortField.setValue(isShort)
        }
      }
      return
    }
    
    if (!youtubeUrl || !apiKey) {
      if (!youtubeUrl) setVideoData(null)
      return
    }
    
    const videoId = extractYouTubeVideoId(youtubeUrl)
    if (!videoId || processedUrls.current.has(videoId) || youtubeUrl === previousUrlRef.current) {
      return
    }
    
    previousUrlRef.current = youtubeUrl
    
    const fetchVideoData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=player,snippet&id=${videoId}&key=${apiKey}`
        const response = await fetch(apiUrl)
        const data = await response.json() as YouTubeResponse
        
        if (data.items?.length > 0) {
          setVideoData(data)
          processedUrls.current.add(videoId)
        } else {
          setError('No video found with that ID')
        }
      } catch (err: any) {
        setError(`Error fetching video data: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }
    
    fetchVideoData()
  }, [youtubeUrl, apiKey, isEditingExistingDoc, shortField])

  useEffect(() => {
    if (!videoData?.items?.length) return
    
    const video = videoData.items[0]
    
    if (titleField?.setValue && (!titleField.value || String(titleField.value).trim() === '')) {
      titleField.setValue(video.snippet.title)
    }
    
    if (embedField?.setValue && video.player?.embedHtml && 
        (!embedField.value || String(embedField.value).trim() === '')) {
      const processedEmbedHtml = processEmbedHtml(video.player.embedHtml)
      embedField.setValue(processedEmbedHtml)
      
      if (sdField?.setValue) {
        const isSDVideo = isSD(processedEmbedHtml)
        sdField.setValue(isSDVideo)
      }
    }
    
    if (descriptionField?.setValue && 
        (!descriptionField.value || String(descriptionField.value).trim() === '')) {
      descriptionField.setValue(video.snippet.description)
    }

    setShowSuccess(true)
    const timer = setTimeout(() => setShowSuccess(false), 1000)
    return () => clearTimeout(timer)
  }, [videoData])

  return (
    <div className="youtube-status">
      {loading && <div className="text-gray-500 text-sm">Loading YouTube data...</div>}
      {error && <div className="text-red-500 text-sm mt-1">{error}</div>}
      {showSuccess && !loading && (
        <div className="text-green-600 text-sm mt-1">
          ✓ YouTube data loaded successfully
        </div>
      )}
    </div>
  )
}

// YouTube Preview Component
export const YouTubePreview = () => {
  const embedField = useField({ path: 'youtube_embed' })
  const ytStartField = useField({ path: 'yt_start' })
  const ytEndField = useField({ path: 'yt_end' })

  const [videoId, setVideoId] = useState<string | null>(null)
  const [player, setPlayer] = useState<any | null>(null)
  const [timeSet, setTimeSet] = useState<number | null>(null)
  const playerContainerRef = useRef<HTMLDivElement>(null)
  const embedValue = embedField?.value

  const updateEmbedWithStartTime = (startTime: number) => {
    if (!embedField?.setValue) return
    
    const currentEmbedValue = String(embedField.value)
    let updatedEmbed = currentEmbedValue
    
    const srcMatch = updatedEmbed.match(/src="([^"]+)"/)
    if (!srcMatch?.[1]) return
    
    let srcUrl = srcMatch[1]
    srcUrl = srcUrl.replace(/[?&]start=\d+/g, '')
    srcUrl += `&start=${startTime}`
    
    updatedEmbed = updatedEmbed.replace(/src="[^"]+"/, `src="${srcUrl}"`)
    embedField.setValue(updatedEmbed)
  }

  const updateEmbedWithEndTime = (endTime: number) => {
    if (!embedField?.setValue) return
    
    const currentEmbedValue = String(embedField.value)
    let updatedEmbed = currentEmbedValue
    
    const srcMatch = updatedEmbed.match(/src="([^"]+)"/)
    if (!srcMatch?.[1]) return
    
    let srcUrl = srcMatch[1]
    srcUrl = srcUrl.replace(/[?&]end=\d+/g, '')
    srcUrl += `&end=${endTime}`
    
    updatedEmbed = updatedEmbed.replace(/src="[^"]+"/, `src="${srcUrl}"`)
    embedField.setValue(updatedEmbed)
  }

  const handleGetCurrentTime = () => {
    if (player?.getCurrentTime) {
      try {
        const currentTime = Math.floor(player.getCurrentTime())
        
        if (ytStartField?.setValue) {
          ytStartField.setValue(currentTime)
          
          const inputs = document.querySelectorAll('input[name="yt_start"]')
          inputs.forEach(input => {
            (input as HTMLInputElement).value = String(currentTime)
            input.dispatchEvent(new Event('input', { bubbles: true }))
            input.dispatchEvent(new Event('change', { bubbles: true }))
          })
          
          updateEmbedWithStartTime(currentTime)
          setTimeSet(currentTime)
          setTimeout(() => setTimeSet(null), 3000)
        }
      } catch (error) {
        // Silent fail
      }
    }
  }

  const SetEndTime = () => {
    if (player?.getCurrentTime) {
      try {
        const currentTime = Math.floor(player.getCurrentTime())
        
        if (ytEndField?.setValue) {
          ytEndField.setValue(currentTime)
          
          const inputs = document.querySelectorAll('input[name="yt_end"]')
          inputs.forEach(input => {
            (input as HTMLInputElement).value = String(currentTime)
            input.dispatchEvent(new Event('input', { bubbles: true }))
            input.dispatchEvent(new Event('change', { bubbles: true }))
          })
          
          updateEmbedWithEndTime(currentTime)
          setTimeSet(currentTime)
          setTimeout(() => setTimeSet(null), 3000)
        }
      } catch (error) {
        // Silent fail
      }
    }
  }

  useEffect(() => {
    if (embedValue) {
      const match = String(embedValue).match(/src="https:\/\/www\.youtube\.com\/embed\/([^?&"]+)/)
      if (match?.[1]) {
        setVideoId(match[1])
      }
    }
  }, [embedValue])

  useEffect(() => {
    if (!videoId) return

    const loadYouTubeApi = () => {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      const firstScriptTag = document.getElementsByTagName('script')[0]
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag)
      } else {
        document.head.appendChild(tag)
      }
    }

    const createPlayer = () => {
      if (!playerContainerRef.current) return
      
      const newPlayer = new window.YT.Player(playerContainerRef.current, {
        videoId: videoId,
        width: '640',
        height: '360',
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0
        },
        events: {
          'onReady': (event: any) => {
            setPlayer(event.target)
          }
        }
      })
    }

    if (window.YT?.Player) {
      createPlayer()
    } else {
      window.onYouTubeIframeAPIReady = createPlayer
      loadYouTubeApi()
    }

    return () => {
      window.onYouTubeIframeAPIReady = () => {}
    }
  }, [videoId])

  return (
    <div className='field-type video-youtube-preview'>
      <label className='field-label'>Preview</label>
      <div className='field-type__wrap'>
        <div className='player-contain'>
        <div ref={playerContainerRef} className='youtube-player-container'></div>
        </div>
        <div className='field-type btn-contain'>
          <Button 
            buttonStyle="secondary" 
            size="small" 
            onClick={handleGetCurrentTime}
            className="btn-first"
          >
            Set start time
          </Button>
          <Button 
            buttonStyle="secondary" 
            size="small" 
            onClick={SetEndTime}
          >
            Set end time
          </Button>
        </div>
      </div>
    </div>
  )
}

// Video Reset Component
export const VideoReset = () => {
  const VideoProviderField = useField({ path: 'video_provider' })
  const YouTubeURLField = useField({ path: 'youtube_url' })
  const YouTubeTitleField = useField({ path: 'youtube_title' })
  const YouTubeDescField = useField({ path: 'youtube_desc' })
  const YouTubeEmbedField = useField({ path: 'youtube_embed' })
  const YouTubeFullWidthField = useField({ path: 'youtube_full_width' })
  const YouTubeShortField = useField({ path: 'youtube_short' })
  const YouTubeSDField = useField({ path: 'youtube_sd' })
  const YouTubeStartEndField = useField({ path: 'youtube_start_end' })
  const YouTubeStartField = useField({ path: 'yt_start' })
  const YouTubeEndField = useField({ path: 'yt_end' })
  const TwitchURLField = useField({ path: 'twitch_url' })
  const TwitchEmbedField = useField({ path: 'twitch_embed' })
  const TwitchTitleField = useField({ path: 'twitch_title' })
  const TwitchDescField = useField({ path: 'twitch_desc' })
  const SelfVideoField = useField({ path: 'video-self-host' })
  const OtherField = useField({ path: 'other_embed' })

  const baseURL = window.location.origin

  const clearVideoFields = async () => {
    const VideoSelfHost = SelfVideoField?.value
    
    // Clear all field values
    VideoProviderField?.setValue?.(null)
    YouTubeURLField?.setValue?.('')
    YouTubeTitleField?.setValue?.('')
    YouTubeDescField?.setValue?.('')
    YouTubeEmbedField?.setValue?.('')
    YouTubeFullWidthField?.setValue?.(false)
    YouTubeShortField?.setValue?.(false)
    YouTubeSDField?.setValue?.(false)
    YouTubeStartEndField?.setValue?.(false)
    YouTubeStartField?.setValue?.('')
    YouTubeEndField?.setValue?.('')
    TwitchURLField?.setValue?.('')
    TwitchEmbedField?.setValue?.('')
    TwitchTitleField?.setValue?.('')
    TwitchDescField?.setValue?.('')
    SelfVideoField?.setValue?.(null)
    OtherField?.setValue?.('')

    if (VideoSelfHost) {
      try {
        const response = await fetch(`${baseURL}/api/media/${VideoSelfHost}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        })
        
        if (!response.ok) {
          // Silent fail
        }
      } catch (error) {
        // Silent fail
      }
    }
  }

  const deleteVideoFields = async () => {
    try {
      await clearVideoFields()
      
      const findRemoveButton = () => {
        const blockContainer = document.querySelector('.lexical-block.lexical-block-block-video')
        if (!blockContainer) return null
        
        let removeButton = blockContainer.querySelector('button.lexical-block__removeButton') ||
                          blockContainer.querySelector('button[title="Remove Block"]')
        
        if (!removeButton) {
          const xIcon = blockContainer.querySelector('svg.icon--x')
          if (xIcon) {
            removeButton = xIcon.closest('button')
          }
        }
        
        if (!removeButton) {
          const parentBlock = blockContainer.closest('.lexical-block__wrapper') || 
                            blockContainer.closest('.blocks-field__block') ||
                            blockContainer.parentElement
                            
          if (parentBlock) {
            removeButton = parentBlock.querySelector('button.lexical-block__removeButton') ||
                          parentBlock.querySelector('button[title="Remove Block"]')
                          
            if (!removeButton) {
              const xIcon = parentBlock.querySelector('svg.icon--x')
              if (xIcon) {
                removeButton = xIcon.closest('button')
              }
            }
          }
        }
        
        return removeButton
      }
      
      const removeButton = findRemoveButton()
      
      if (removeButton) {
        try {
          (removeButton as HTMLElement).click()
        } catch (clickError) {
          const clickEvent = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window
          })
          removeButton.dispatchEvent(clickEvent)
        }
      } else {
        alert('Could not find the remove button. Please use the standard remove button at the top of the block (with X icon).')
      }
    } catch (error) {
      console.error('Error in deleteVideoFields:', error)
      alert('An error occurred while trying to delete the block. Please use the standard remove button.')
    }
  }

  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearVideoFields}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteVideoFields}
      >
        Delete block
      </Button>
    </div>
  )
}

// Default exports for backward compatibility
export default VideoReset