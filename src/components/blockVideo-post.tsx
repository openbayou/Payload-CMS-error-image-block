'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useField, useDocumentInfo, Button } from '@payloadcms/ui'

// Types and Interfaces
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

interface YouTubeResponse {
  items: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      publishedAt: string;
      channelTitle: string;
      tags?: string[];
      thumbnails?: {
        default?: { url: string; width: number; height: number; };
        medium?: { url: string; width: number; height: number; };
        high?: { url: string; width: number; height: number; };
        standard?: { url: string; width: number; height: number; };
        maxres?: { url: string; width: number; height: number; };
      };
    };
    player?: { embedHtml: string; };
  }>;
}

enum TwitchContentType {
  NONE = 'none',
  VIDEO = 'video'
}

// Utility Functions
const getCurrentDomain = (): string => {
  if (typeof window !== 'undefined') {
    return window.location.hostname;
  }
  return '';
}

const extractTwitchVideoId = (url: string): string => {
  if (!url) return ''
  const regex = /https:\/\/(?:www\.)?twitch\.tv\/videos\/(\d+)/
  const match = url.match(regex)
  return match && match[1] ? match[1] : ''
}

const extractYouTubeVideoId = (url: string | undefined): string | null => {
  if (!url) return null;
  
  let videoId = null;
  
  if (url.includes('youtube.com/watch?v=')) {
    const urlParams = new URLSearchParams(url.split('?')[1]);
    videoId = urlParams.get('v');
  } else if (url.includes('youtu.be/')) {
    videoId = url.split('youtu.be/')[1];
    if (videoId && videoId.includes('?')) {
      videoId = videoId.split('?')[0];
    }
  }
  
  return videoId;
}

const processThumbnailUrl = (url: string): string => {
  if (!url) return ''
  return url.replace('%{width}x%{height}', '1280x720')
}

const processYouTubeEmbedHtml = (embedHtml: string): string => {
  let processed = embedHtml.replace('src="//www.youtube.com', 'src="https://www.youtube.com');
  processed = processed.replace('allow="accelerometer; autoplay; ', 'allow="accelerometer; ');
  processed = processed.replace('allow="autoplay; ', 'allow="');
  processed = processed.replace('; autoplay; ', '; ');
  processed = processed.replace('; autoplay"', '"');
  return processed;
}

const extractBestThumbnail = (thumbnails: any): string | null => {
  if (!thumbnails) return null;
  
  const qualityOrder = ['maxres', 'standard', 'high', 'medium', 'default'];
  
  for (const quality of qualityOrder) {
    if (thumbnails[quality] && thumbnails[quality].url) {
      return thumbnails[quality].url;
    }
  }
  
  return null;
}

const formatVideoEmbedCode = (videoId: string): string => {
  const domain = getCurrentDomain();
  return `<iframe src="https://player.twitch.tv/?video=${videoId}&parent=${domain}" frameborder="0" allowfullscreen="true" scrolling="no" height="378" width="620"></iframe>`;
}

const generateSimpleAlt = (userData: string): string => {
  return userData ? `${userData}, Twitch` : 'Twitch';
}

// Shared image upload function
const handleImageUpload = async (
  imageUrl: string,
  videoId: string,
  altText: string,
  setImageField: (value: any) => void,
  setImageUploading: (value: boolean) => void,
  setImageError: (value: string) => void,
  platform: 'youtube' | 'twitch'
): Promise<void> => {
  if (!imageUrl || !setImageField) {
    return
  }

  setImageUploading(true)
  setImageError('')

  try {
    const filename = `${platform}-${videoId}.jpg`

    const response = await fetch(imageUrl)
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`)
    }
    
    const blob = await response.blob()
    const fileType = blob.type || 'image/jpeg'
    const file = new File([blob], filename, { type: fileType })
    
    const formData = new FormData()
    formData.append('file', file)
    formData.append('alt', altText)
    formData.append('altText', altText)
    formData.append('alt_text', altText)
    
    const metadata = JSON.stringify({ alt: altText })
    formData.append('metadata', metadata)
    
    const uploadResponse = await fetch('/api/media', {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    
    const responseText = await uploadResponse.text()
    
    let responseData: any
    try {
      if (responseText) {
        responseData = JSON.parse(responseText)
      }
    } catch (e) {
      // Silent fail for parsing errors
    }
    
    if (!uploadResponse.ok) {
      throw new Error(`Upload failed: ${uploadResponse.status}`)
    }
    
    let mediaId: string | null = null
    
    if (responseData) {
      if (responseData.id) {
        mediaId = responseData.id
      } else if (responseData.doc && responseData.doc.id) {
        mediaId = responseData.doc.id
      } else if (responseData.document && responseData.document.id) {
        mediaId = responseData.document.id
      }
      
      if (mediaId) {
        setImageField(mediaId)
        
        try {
          await fetch(`/api/media/${mediaId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            body: JSON.stringify({ 
              alt: altText,
              altText: altText,
              alt_text: altText 
            }),
            credentials: 'include',
          })
        } catch (updateError) {
          // Silent fail for alt text update
        }
      }
    }
  } catch (err: any) {
    setImageError(`Error uploading thumbnail: ${err.message}`)
  } finally {
    setImageUploading(false)
  }
}

// 1. Simple Copy Title Component
export const SimpleCopyTitle = () => {
  const handleCopyClick = () => {
    const titleElement = document.querySelector('textarea[name="title"]') as HTMLTextAreaElement
    if (!titleElement) {
      return
    }

    const buttonElement = document.querySelector('.copy-title-button')
    if (!buttonElement) {
      return
    }

    const fieldContainer = buttonElement.closest('.field-type')
    if (!fieldContainer) {
      return
    }

    const inputElement = fieldContainer.querySelector('input, textarea') as HTMLInputElement | HTMLTextAreaElement
    if (!inputElement) {
      return
    }

    const valueToUse = inputElement.value

    if (valueToUse) {
      titleElement.focus()
      titleElement.value = ''
      document.execCommand('insertText', false, valueToUse)
      titleElement.value = valueToUse
      
      try {
        const textNode = document.createTextNode(valueToUse)
        titleElement.innerHTML = ''
        titleElement.appendChild(textNode)
      } catch (e) {
        // Silent fail
      }
      
      const events = ['input', 'change', 'keyup', 'blur']
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true })
        titleElement.dispatchEvent(event)
      })
      
      setTimeout(() => {
        titleElement.blur()
      }, 300)
    }
  }

  return (
    <div className="copy-title-button">
      <Button 
        buttonStyle="primary" 
        onClick={handleCopyClick}
        size="small"
        type="button"
      >
        Set title
      </Button>
    </div>
  )
}

// 2. Video Alt Tag Updater Component
export const VideoAltTagUpdater = () => {
  const documentFields = {
    twitch: {
      image: 'post_twitch_image',
      alt: 'post_twitch_imgalt',
      url: 'post_twitch_url'
    },
    youtube: {
      image: 'post_youtube_image',
      alt: 'post_youtube_imgalt',
      url: 'post_youtube_url'
    }
  }

  const { value: twitchUrl } = useField<string>({ path: documentFields.twitch.url })
  const { value: youtubeUrl } = useField<string>({ path: documentFields.youtube.url })

  const fieldSet = twitchUrl ? documentFields.twitch : documentFields.youtube

  const { value: image } = useField<any>({ path: fieldSet.image })
  const { value: altText } = useField<string>({ path: fieldSet.alt })
  const { id } = useDocumentInfo()
  
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let timeout: NodeJS.Timeout | undefined
    if (success || error) {
      timeout = setTimeout(() => {
        setSuccess(false)
        setError(null)
      }, 3000)
    }
    return () => {
      if (timeout) clearTimeout(timeout)
    }
  }, [success, error])

  const updateAltTag = async () => {
    if (!altText || !id) {
      setError('Missing alt text or document ID')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const response = await fetch(`/api/media/${image}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          alt: altText,
        }),
      })
      
      if (!response.ok) {
        throw new Error('Failed to update alt text')
      }
      
      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const sourceType = twitchUrl ? 'Twitch' : 'YouTube'

  return (
    <div className="copy-title-button">
      <Button 
        onClick={updateAltTag}
        disabled={loading || !altText}
        size="small"
        type="button"
      >
        {loading ? 'Updating...' : `Update Image alt tags`}
      </Button>
      
      {success && (
        <div className="success-message" style={{ color: 'green', marginTop: '5px' }}>
          Alt tag updated successfully!
        </div>
      )}
      
      {error && (
        <div className="error-message" style={{ color: 'red', marginTop: '5px' }}>
          Error: {error}
        </div>
      )}
    </div>
  )
}

// 3. Twitch Auth Component
export const TwitchAuthComponent = () => {
  const { id } = useDocumentInfo()
  const [isInitialized, setIsInitialized] = useState(false)
  
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [tokenData, setTokenData] = useState<TokenData | null>(null)
  const [videoData, setVideoData] = useState<VideoData | null>(null)
  const [contentId, setContentId] = useState('')
  const [contentType, setContentType] = useState<TwitchContentType>(TwitchContentType.NONE)
  
  const [imageUploading, setImageUploading] = useState(false)
  const [imageError, setImageError] = useState('')
  
  const { value: twitchUrl, setValue: setTwitchUrl } = useField<string>({ path: 'post_twitch_url' })
  const { value: twitchImgAlt, setValue: setTwitchImgAlt } = useField<string>({ path: 'post_twitch_imgalt' })
  const { value: twitchImage, setValue: setTwitchImage } = useField<string>({ path: 'post_twitch_image' })
  const { value: twitchTitle, setValue: setTwitchTitle } = useField<string>({ path: 'post_twitch_title' })
  const { value: twitchDesc, setValue: setTwitchDesc } = useField<string>({ path: 'post_twitch_desc' })
  const { value: twitchEmbed, setValue: setTwitchEmbed } = useField<string>({ path: 'post_twitch_embed' })

  useEffect(() => {
    if (!isInitialized && twitchUrl) {
      setIsInitialized(true)
      
      const videoId = extractTwitchVideoId(twitchUrl)
      if (videoId) {
        setContentType(TwitchContentType.VIDEO)
        setContentId(videoId)
        generateToken()
        return
      }
      
      setContentType(TwitchContentType.NONE)
      setContentId('')
    }
  }, [twitchUrl, isInitialized])

  useEffect(() => {
    if (videoData) {
      const timer = setTimeout(() => {
        setVideoData(null)
      }, 3000)
      
      return () => clearTimeout(timer)
    }
  }, [videoData])
  
  useEffect(() => {
    if (tokenData && tokenData.access_token && contentId && !id) {
      if (contentType === TwitchContentType.VIDEO) {
        fetchVideoData(tokenData.access_token, contentId)
      }
    }
  }, [tokenData, contentId, contentType, id])

  useEffect(() => {
    if (videoData && videoData.thumbnail_url && !twitchImage && !imageUploading && !id) {
      const processedImageUrl = processThumbnailUrl(videoData.thumbnail_url)
      if (processedImageUrl) {
        const altText = twitchImgAlt || `Twitch thumbnail for ${videoData.id}`
        handleImageUpload(
          processedImageUrl, 
          videoData.id, 
          altText,
          setTwitchImage,
          setImageUploading,
          setImageError,
          'twitch'
        )
      }
    }
  }, [videoData, twitchImage, id])

  const generateToken = async () => {
    if (id) return
    
    setIsLoading(true)
    setErrorMessage('')
    
    try {
      const response = await fetch('/api/globals/externalAPI')
      const data = await response.json()
      
      if (!data || !data.apiSettings || !data.apiSettings.twitch_api || !data.apiSettings.twitch_api_secret) {
        throw new Error('Twitch API credentials are not set')
      }
      
      const clientId = data.apiSettings.twitch_api
      const clientSecret = data.apiSettings.twitch_api_secret
      
      const tokenResponse = await fetch('https://id.twitch.tv/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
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
    if (id) return
    
    setIsLoading(true)
    setErrorMessage('')
    setVideoData(null)
    
    try {
      const response = await fetch('/api/globals/externalAPI')
      const data = await response.json()
      
      if (!data || !data.apiSettings || !data.apiSettings.twitch_api) {
        throw new Error('Twitch API client ID is not set')
      }
      
      const clientId = data.apiSettings.twitch_api
      
      const videoResponse = await fetch(`https://api.twitch.tv/helix/videos?id=${videoId}`, {
        method: 'GET',
        headers: {
          'Client-ID': clientId,
          'Authorization': `Bearer ${accessToken}`,
        },
      })
      
      const videoDataResponse = await videoResponse.json()
      
      if (!videoResponse.ok) {
        throw new Error(videoDataResponse.message || 'Failed to fetch video data from Twitch')
      }
      
      if (videoDataResponse.data && videoDataResponse.data.length > 0) {
        const fetchedVideoData = videoDataResponse.data[0]
        setVideoData(fetchedVideoData)
        
        if (fetchedVideoData.title) {
          setTwitchTitle(fetchedVideoData.title)
        }
        
        if (fetchedVideoData.description) {
          setTwitchDesc(fetchedVideoData.description)
        }
        
        const embedCode = formatVideoEmbedCode(videoId)
        setTwitchEmbed(embedCode)
        
        if (fetchedVideoData.user_name) {
          const simpleAlt = generateSimpleAlt(fetchedVideoData.user_name)
          setTwitchImgAlt(simpleAlt)
        }
      } else {
        throw new Error('No video data found for the provided ID')
      }
      
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to fetch video data')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {isLoading && !id && (
        <p style={{ color: 'var(--theme-text-500)' }}>
          Loading data from Twitch...
        </p>
      )}
      
      {imageUploading && !id && (
        <p style={{ color: 'var(--theme-text-500)' }}>
          Uploading thumbnail image...
        </p>
      )}
      
      {errorMessage && !id && (
        <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>
          Error: {errorMessage}
        </p>
      )}
      
      {imageError && !id && (
        <p style={{ color: 'var(--theme-error-500)', marginBottom: '15px' }}>
          Error: {imageError}
        </p>
      )}
      
      {videoData && !id && (
        <p style={{ marginTop: '15px', color: 'var(--theme-success-500)' }}>
          ✓ Video data successfully fetched and fields updated
        </p>
      )}
    </>
  )
}

// 4. YouTube Data Fetcher Component
export const YouTubeDataFetcher = ({ path }: { path: string }) => {
  const field = useField({ path })
  const youtubeUrl = field?.value as string | undefined
  const [videoData, setVideoData] = useState<YouTubeResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  
  const [imageUploading, setImageUploading] = useState<boolean>(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string>('')
  
  const [processingComplete, setProcessingComplete] = useState<boolean>(false)
  
  const { id } = useDocumentInfo()
  
  const processedUrls = useRef<Set<string>>(new Set())
  const previousUrlRef = useRef<string | undefined>(undefined)
  const isEditingExistingDoc = Boolean(id)
  const initialLoadRef = useRef<boolean>(false)

  const titleField = useField({ path: 'post_youtube_title' })
  const embedField = useField({ path: 'post_youtube_embed' })
  const descriptionField = useField({ path: 'post_youtube_desc' })
  const imgAltField = useField({ path: 'post_youtube_imgalt' })
  const imageField = useField({ path: 'post_youtube_image' })

  useEffect(() => {
    const fetchApiKey = async (): Promise<void> => {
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
    if (isEditingExistingDoc && (imageField?.value || titleField?.value)) {
      setProcessingComplete(true)
      if (youtubeUrl) {
        const videoId = extractYouTubeVideoId(youtubeUrl)
        if (videoId) {
          processedUrls.current.add(videoId)
        }
      }
    }
  }, [isEditingExistingDoc, imageField?.value, titleField?.value, youtubeUrl])

  useEffect(() => {
    if (isEditingExistingDoc && !initialLoadRef.current) {
      initialLoadRef.current = true
      
      if (processingComplete) {
        return
      }
    }
    
    if (!youtubeUrl || !apiKey) {
      if (!youtubeUrl) {
        setVideoData(null)
      }
      return
    }
    
    const videoId = extractYouTubeVideoId(youtubeUrl)
    if (!videoId) return
    
    if (processedUrls.current.has(videoId) || processingComplete) {
      return
    }
    
    if (youtubeUrl === previousUrlRef.current) {
      return
    }
    
    previousUrlRef.current = youtubeUrl
    
    const fetchVideoData = async (): Promise<void> => {
      setLoading(true)
      setError(null)
      
      try {
        const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=player,snippet&id=${videoId}&key=${apiKey}`
        const response = await fetch(apiUrl)
        const data = await response.json() as YouTubeResponse
        
        if (data.items && data.items.length > 0) {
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
  }, [youtubeUrl, apiKey, isEditingExistingDoc, processingComplete])

  const [showSuccess, setShowSuccess] = useState<boolean>(false)

  const updateField = (field: any, value: any): boolean => {
    if (field?.setValue && (!field.value || String(field.value).trim() === '')) {
      field.setValue(value)
      return true
    }
    return false
  }

  useEffect(() => {
    if (!videoData || !videoData.items || videoData.items.length === 0 || processingComplete) {
      return
    }
    
    const video = videoData.items[0]
    
    let changesApplied = false
    
    changesApplied = updateField(titleField, video.snippet.title) || changesApplied
    
    if (video.player?.embedHtml) {
      const processedEmbedHtml = processYouTubeEmbedHtml(video.player.embedHtml)
      changesApplied = updateField(embedField, processedEmbedHtml) || changesApplied
    }
    
    changesApplied = updateField(descriptionField, video.snippet.description) || changesApplied
    
    if (video.snippet.tags && video.snippet.tags.length > 0) {
      const tagsString = video.snippet.tags.join(', ')
      changesApplied = updateField(imgAltField, tagsString) || changesApplied
    }

    if (video.snippet && video.snippet.thumbnails && !imageField?.value) {
      const thumbnailUrl = extractBestThumbnail(video.snippet.thumbnails)
      
      if (thumbnailUrl) {
        setImageUrl(thumbnailUrl)
        changesApplied = true
      }
    }

    if (changesApplied) {
      setShowSuccess(true)
      setTimeout(() => {
        setShowSuccess(false)
      }, 1000)
    } else {
      setProcessingComplete(true)
    }
    
  }, [videoData, processingComplete])

  useEffect(() => {
    if (imageUrl && !imageUploading && !imageField?.value && !processingComplete) {
      const videoId = videoData?.items[0]?.id
      if (videoId) {
        const altText = videoData?.items[0]?.snippet?.tags?.join(', ') || 
                       videoData?.items[0]?.snippet?.title || 
                       `YouTube thumbnail for ${videoId}`
        
        handleImageUpload(
          imageUrl, 
          videoId, 
          altText,
          imageField.setValue,
          setImageUploading,
          setImageError,
          'youtube'
        ).then(() => {
          setProcessingComplete(true)
        })
      }
    }
  }, [imageUrl, imageField?.value, videoData, processingComplete])

  useEffect(() => {
    if (youtubeUrl !== previousUrlRef.current) {
      setProcessingComplete(false)
    }
  }, [youtubeUrl])

  return (
    <div className="youtube-status">
      {loading && <div className="text-gray-500 text-sm">Loading YouTube data...</div>}
      {imageUploading && <div className="text-gray-500 text-sm">Uploading thumbnail image...</div>}
      {error && <div className="text-red-500 text-sm mt-1">{error}</div>}
      {imageError && <div className="text-red-500 text-sm mt-1">{imageError}</div>}
      {showSuccess && !loading && !imageUploading && (
        <div className="text-green-600 text-sm mt-1">
          ✓ YouTube data loaded successfully
        </div>
      )}
    </div>
  )
}

// 5. Reset Video Post Component
export const ResetVideoPost = () => {
  const VideoPostProviderField = useField({ path: 'post_video_provider' })
  const PostYouTubeURLField = useField({ path: 'post_youtube_url' })
  const PostYouTubeTitleField = useField({ path: 'post_youtube_title' })
  const PostYouTubeDescField = useField({ path: 'post_youtube_desc' })
  const PostYouTubeEmbedField = useField({ path: 'post_youtube_embed' })
  const PostYouTubeImgAltField = useField({ path: 'post_youtube_imgalt' })
  const PostYouTubeImg = useField({ path: 'post_youtube_image' })
  const PostTwitchURLField = useField({ path: 'post_twitch_url' })
  const PostTwitchEmbedField = useField({ path: 'post_twitch_embed' })
  const PostTwitchTitleField = useField({ path: 'post_twitch_title' })
  const PostTwitchDescField = useField({ path: 'post_twitch_desc' })
  const PostTwitchImgAltField = useField({ path: 'post_twitch_imgalt' })
  const PostTwitchImgField = useField({ path: 'post_twitch_image' })
  const PostVideoField = useField({ path: 'post_selfhost-video' })
  const PostVideoTitleField = useField({ path: 'post_selfhost_title' })
  const PostVideoDescField = useField({ path: 'post_selfhost_desc' })
  const PostVideoImgAltField = useField({ path: 'post_selfhost_imgalt' })

  const baseURL = window.location.origin

  const clearVideoPostFields = async () => {
    // Extract string IDs from field values (they might be objects with id property)
    const getMediaId = (fieldValue: any): string | null => {
      if (typeof fieldValue === 'string') return fieldValue
      if (fieldValue && typeof fieldValue === 'object' && fieldValue.id) return fieldValue.id
      return null
    }

    const YTimageId = getMediaId(PostYouTubeImg?.value)
    const TwitchImageId = getMediaId(PostTwitchImgField?.value)
    const VideoId = getMediaId(PostVideoField?.value)

    // Clear all field values
    if (VideoPostProviderField?.setValue) VideoPostProviderField.setValue(null)
    if (PostYouTubeURLField?.setValue) PostYouTubeURLField.setValue('')
    if (PostYouTubeTitleField?.setValue) PostYouTubeTitleField.setValue('')
    if (PostYouTubeDescField?.setValue) PostYouTubeDescField.setValue('')
    if (PostYouTubeEmbedField?.setValue) PostYouTubeEmbedField.setValue('')
    if (PostYouTubeImgAltField?.setValue) PostYouTubeImgAltField.setValue('')
    if (PostYouTubeImg?.setValue) PostYouTubeImg.setValue(null)
    if (PostTwitchURLField?.setValue) PostTwitchURLField.setValue('')
    if (PostTwitchEmbedField?.setValue) PostTwitchEmbedField.setValue('')
    if (PostTwitchTitleField?.setValue) PostTwitchTitleField.setValue('')
    if (PostTwitchDescField?.setValue) PostTwitchDescField.setValue('')
    if (PostTwitchImgAltField?.setValue) PostTwitchImgAltField.setValue('')
    if (PostVideoTitleField?.setValue) PostVideoTitleField.setValue('')
    if (PostVideoDescField?.setValue) PostVideoDescField.setValue('')
    if (PostVideoImgAltField?.setValue) PostVideoImgAltField.setValue('')

    // Delete media items
    const deleteMedia = async (mediaId: string) => {
      try {
        const response = await fetch(`${baseURL}/api/media/${mediaId}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (error) {
        // Silent fail
      }
    }

    if (YTimageId) await deleteMedia(YTimageId)
    if (TwitchImageId) await deleteMedia(TwitchImageId)
    if (VideoId) await deleteMedia(VideoId)
  }

  const deleteVideoPostFields = async () => {
    try {
      await clearVideoPostFields()
      
      const findRemoveButton = () => {
        const blockContainer = document.querySelector('.lexical-block-block-video-post')
        
        if (!blockContainer) {
          return null
        }
        
        let removeButton = blockContainer.querySelector('button.lexical-block__removeButton')
        
        if (!removeButton) {
          removeButton = blockContainer.querySelector('button[title="Remove Block"]')
        }
        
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
      alert('An error occurred while trying to delete the block. Please use the standard remove button.')
    }
  }

  return (
    <div className='field-type btn-contain'>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={clearVideoPostFields}
        className="btn-first"
      >
        Reset
      </Button>
      <Button 
        buttonStyle="secondary" 
        size="small" 
        onClick={deleteVideoPostFields}
      >
        Delete block
      </Button>
    </div>
  )
}

// 6. Auto Remove Block Component
export const AutoRemoveBlock = () => {
  const documentInfo = useDocumentInfo()
  const [isInitialized, setIsInitialized] = useState(false)
  const moreButtonClickedRef = useRef(false)

  useEffect(() => {
    const clickRemoveButton = () => {
      if (moreButtonClickedRef.current) return

      const moreButton = document.querySelector('.popup-button.array-actions__button')
      
      if (moreButton) {
        ;(moreButton as HTMLElement).click()
        moreButtonClickedRef.current = true
        
        setTimeout(() => {
          const removeButton = document.querySelector('.popup-button-list__button.array-actions__action.array-actions__remove')
          
          if (removeButton) {
            ;(removeButton as HTMLElement).click()
          } else {
            moreButtonClickedRef.current = false
          }
        }, 1)
      }
    }

    if (!isInitialized) {
      setIsInitialized(true)
      return
    }

    const initialTimer = setTimeout(() => {
      clickRemoveButton()
    }, 800)

    const intervalId = setInterval(() => {
      if (!moreButtonClickedRef.current) {
        clickRemoveButton()
      } else {
        clearInterval(intervalId)
      }
    }, 1000)

    return () => {
      clearTimeout(initialTimer)
      clearInterval(intervalId)
    }
  }, [isInitialized])

  useEffect(() => {
    if (documentInfo) {
      // Document loaded
    }
  }, [documentInfo])

  return null
}

// Default export for backward compatibility
export default {
  SimpleCopyTitle,
  VideoAltTagUpdater,
  TwitchAuthComponent,
  YouTubeDataFetcher,
  ResetVideoPost,
  AutoRemoveBlock
}