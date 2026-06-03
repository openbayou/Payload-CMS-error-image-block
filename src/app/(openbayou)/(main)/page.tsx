// app/(openabyou)/(main)/page.tsx
import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import Image from 'next/image'
import { Post, Episode, PostSettings, Media, Category, Gallery } from '@/payload-types'

// Import your static images
import noImg1024 from '../img/no_img_1024.png'
import noImg620 from '../img/no_img_620.png'
import noImgMedia from '../img/media_noimg.png'


// Cached function to get all content in optimized calls
const getAllContent = cache(async () => {
  const payload = await getPayload({ config })
  
  // Get posts, galleries, and episodes in parallel
  const [postsResult, galleriesResult, episodesResult] = await Promise.all([
    payload.find({
      collection: 'post',
      sort: '-createdAt',
      depth: 2,
      limit: 100,
      where: {
        post_status: {
          equals: 'publish'
        }
      }
    }),
    payload.find({
      collection: 'gallery',
      sort: '-createdAt',
      depth: 2,
      limit: 100,
      where: {
        post_status: {
          equals: 'publish'
        }
      }
    }),
    payload.find({
      collection: 'episode', 
      sort: '-createdAt',
      depth: 2,
      limit: 2,
      where: {
        and: [
          {
            post_status: {
              equals: 'publish'
            }
          },
          {
            'podcast_show_category.category_name': {
              not_in: ['Announcement', 'Announcements', 'announcement', 'announcements']
            }
          },
          {
            'podcast_shows.slug': {
              in: ['bayou', 'candlestick']
            }
          }
        ]
      }
    })
  ])

  return {
    posts: postsResult.docs,
    galleries: galleriesResult.docs,
    episodes: episodesResult.docs
  }
})

// Extended types with collection identifiers
type PostWithCollection = Post & {
  collection: 'post'
}

type GalleryWithCollection = Gallery & {
  collection: 'gallery'
}

type EpisodeWithCollection = Episode & {
  collection: 'episode'
}

type ContentItem = PostWithCollection | GalleryWithCollection | EpisodeWithCollection

export default async function HomePage() {
  const { posts, galleries, episodes } = await getAllContent()
  
  // Add this helper function with your other helper functions
  const getPostType = (postSettings?: PostSettings[] | null): 'normal' | 'major' | null => {
    if (!postSettings || !Array.isArray(postSettings)) return null
    
    const settingsBlock = postSettings.find(block => block.blockType === 'postSettings')
    if (!settingsBlock || !settingsBlock.post_type) return null
    
    return settingsBlock.post_type
  }

  // Helper function to safely get category name
  const getCategoryName = (category?: string | Category | null): string | undefined => {
    if (!category) return undefined
    if (typeof category === 'string') return category
    if (typeof category === 'object' && 'category_name' in category) {
      return category.category_name
    }
    return undefined
  }

  // Helper function to get cover image from postSettings
  const getCoverImage = (postSettings?: PostSettings[] | null) => {
    if (!postSettings || !Array.isArray(postSettings)) return null
    
    const settingsBlock = postSettings.find(block => block.blockType === 'postSettings')
    if (!settingsBlock || !settingsBlock.cover_image) return null
    
    // Handle both string ID and populated Media object
    if (typeof settingsBlock.cover_image === 'object' && settingsBlock.cover_image !== null && 'url' in settingsBlock.cover_image) {
      const media = settingsBlock.cover_image as Media
      
      return {
        originalUrl: media.url,
        firstImgUrl: media.sizes?.['first-img']?.url,
        firstImgVideoUrl: media.sizes?.['first-img-media']?.url,
        thumbnailUrl: media.sizes?.['thumbnail']?.url,
        alt: media.alt,
        credit: media.credit
      }
    }
    
    return null
  }

  // Helper function to get gallery cover image from blockGallery
const getGalleryCoverImage = (blockGallery?: any[] | null) => {
  if (!blockGallery || !Array.isArray(blockGallery)) return null
  
  const galleryBlock = blockGallery.find(block => block.blockType === 'block-gallery')
  if (!galleryBlock || !galleryBlock.gallery || !Array.isArray(galleryBlock.gallery) || galleryBlock.gallery.length === 0) return null
  
  // Get the first image from the gallery array
  const firstImage = galleryBlock.gallery[0]
  
  // Handle both string ID and populated Media object
  if (typeof firstImage === 'object' && firstImage !== null && 'url' in firstImage) {
    const media = firstImage as Media
    
    return {
      originalUrl: media.url,
      firstImgUrl: media.sizes?.['first-img']?.url,
      firstImgVideoUrl: media.sizes?.['first-img-media']?.url,
      thumbnailUrl: media.sizes?.['thumbnail']?.url,
      alt: media.alt,
      credit: media.credit
    }
  }
  
  return null
}

  // Helper function to count images in gallery
  const getGalleryImageCount = (blockGallery?: any[] | null): number => {
    if (!blockGallery || !Array.isArray(blockGallery)) return 0
    
    const galleryBlock = blockGallery.find(block => block.blockType === 'block-gallery')
    if (!galleryBlock || !galleryBlock.gallery || !Array.isArray(galleryBlock.gallery)) return 0
    
    return galleryBlock.gallery.length
  }

  // Helper function to get post description from postSettings
  const getPostDescription = (postSettings?: PostSettings[] | null): string | null => {
    if (!postSettings || !Array.isArray(postSettings)) return null
    
    const settingsBlock = postSettings.find(block => block.blockType === 'postSettings')
    if (!settingsBlock || !settingsBlock.post_description) return null
    
    return settingsBlock.post_description
  }

  // Helper function to get gallery description
  const getGalleryDescription = (gallery: Gallery): string | null => {
    return gallery.galleryDesc || null
  }

  // Helper function to check if post is video
  const isVideoPost = (post: Post): boolean => {
    const categoryName = getCategoryName(post.category)
    return ['Video', 'video'].includes(categoryName || '')
  }

  // Helper function to get the effective publish date for sorting
  const getEffectiveDate = (item: ContentItem): Date => {
    if (item.collection === 'post') {
      const post = item as PostWithCollection
      return new Date(post.publishDate || post['past-setDate'] || post.createdAt)
    } else if (item.collection === 'gallery') {
      const gallery = item as GalleryWithCollection
      return new Date(gallery.publishDate || gallery['past-setDate'] || gallery.createdAt)
    } else {
      // Episode
      return new Date(item.createdAt)
    }
  }

  // Combine posts and galleries for hero selection
  const postsWithCollection: PostWithCollection[] = posts.map(post => ({ ...post, collection: 'post' as const }))
  const galleriesWithCollection: GalleryWithCollection[] = galleries.map(gallery => ({ ...gallery, collection: 'gallery' as const }))
  
  const allPostsAndGalleries = [...postsWithCollection, ...galleriesWithCollection]
    .sort((a, b) => getEffectiveDate(b).getTime() - getEffectiveDate(a).getTime())

  // Find first non-video item (post or gallery) for hero
  const firstNonVideoItem = allPostsAndGalleries.find(item => {
    if (item.collection === 'gallery') return true // Galleries are never videos
    return !isVideoPost(item as Post)
  })

  // Find first video post
  const firstVideoPost = posts.find(post => isVideoPost(post))

  // First query content: arranged in order - non-video post/gallery
  const firstQueryContent: ContentItem[] = []
  
  // Add first non-video item (post or gallery)
  if (firstNonVideoItem) {
    firstQueryContent.push(firstNonVideoItem)
  }
  
  // Combine two podcast episodes and video in first-section-right
  const rightSectionContent: ContentItem[] = []
  
  // Add both episodes
  episodes.forEach(episode => {
    rightSectionContent.push({ ...episode, collection: 'episode' as const })
  })
  
  // Add video post
  if (firstVideoPost) {
    rightSectionContent.push({ ...firstVideoPost, collection: 'post' as const })
  }

  // Combine remaining posts and galleries, then sort by date
  const usedItemIds = [firstNonVideoItem?.id, firstVideoPost?.id].filter(Boolean)
  const remainingContent: ContentItem[] = allPostsAndGalleries
    .filter(item => !usedItemIds.includes(item.id))
    .sort((a, b) => getEffectiveDate(b).getTime() - getEffectiveDate(a).getTime())

  const isFirstPostMajor = firstNonVideoItem?.collection === 'post' 
    ? getPostType((firstNonVideoItem as PostWithCollection).postSettings) === 'major' 
    : false

  // Render function for first query item (non-video posts or galleries)
  const renderFirstQueryItem = (item: ContentItem) => {
    if (item.collection === 'gallery') {
      const gallery = item as GalleryWithCollection
      const coverImage = getGalleryCoverImage(gallery.blockGallery) as { 
        originalUrl: string; 
        firstImgUrl?: string; 
        firstImgVideoUrl?: string;
        alt?: string;
        credit?: string;
      } | null
      const galleryDescription = getGalleryDescription(gallery)
      const imageCount = getGalleryImageCount(gallery.blockGallery)
      
      const photoCredit = coverImage?.credit || null
      const href = `/gallery/${gallery.slug || 'no-slug'}`
      
      return (
        <section key={`${item.collection}-${item.id}`} className="first-section">
          <div className='top-img relative'>
            <Link href={href}>
              {coverImage?.originalUrl ? (
                <picture>
                  <source 
                    srcSet={coverImage.firstImgVideoUrl || noImg620.src} 
                    media="(max-width: 601px)" 
                  />
                  <source srcSet={coverImage.firstImgUrl || coverImage.originalUrl} />
                  <img
                    className="nolazy"
                    src={coverImage.firstImgUrl || coverImage.originalUrl}
                    width="1024"
                    height="576"
                    alt={coverImage.alt || gallery.title}
                  />
                </picture>
              ) : (
                <picture>
                  <source srcSet={noImg620.src} media="(max-width: 601px)" />
                  <source srcSet={noImg1024.src} />
                  <img 
                    className="nolazy" 
                    src={noImg1024.src} 
                    width="1024" 
                    height="576" 
                    alt={gallery.title}
                  />
                </picture>
              )}
            </Link>
            
            {photoCredit && (
              <div className="top-photo-credit absolute photo-box vcenter">
                {photoCredit}
              </div>
            )}
          </div>
          <div className='right-panel vcenter'>
            <div className="top">
              <span className='cat-box'>Photo gallery</span>
              <div className='pipe'>|</div><span className='gallery-id'>{imageCount} {imageCount === 1 ? 'image' : 'images'}</span>
            </div>
            
            <h1 className="post-title">
              <Link href={href}>{gallery.title}</Link>
            </h1>

            {galleryDescription && <p className="post-description">{galleryDescription}</p>}
          </div>
        </section>
      )
    }

    const post = item as PostWithCollection
    const categoryName = getCategoryName(post.category)
    const coverImage = getCoverImage(post.postSettings) as { 
      originalUrl: string; 
      firstImgUrl?: string; 
      firstImgVideoUrl?: string;
      alt?: string 
    } | null
    const postDescription = getPostDescription(post.postSettings)
    const postType = getPostType(post.postSettings)
    
    const photoCredit = coverImage && typeof coverImage === 'object' && 'credit' in coverImage 
      ? (coverImage as any).credit 
      : null
    
    // Update href to include /main/ for major posts
    const href = postType === 'major' 
      ? `/post/main-topic/${post.slug || 'no-slug'}` 
      : `/post/${post.slug || 'no-slug'}`
    
    if (postType === 'major') {
      return (
        <section key={`${item.collection}-${item.id}`} className="first-major-post">
          <div className='top-img relative'>
            <Link href={href}>
              {coverImage?.originalUrl ? (
                <picture>
                  <source 
                    srcSet={coverImage.firstImgVideoUrl || noImg620.src} 
                    media="(max-width: 601px)" 
                  />
                  <source srcSet={coverImage.firstImgUrl || coverImage.originalUrl} />
                  <img
                    className="nolazy"
                    src={coverImage.firstImgUrl || coverImage.originalUrl}
                    width="1024"
                    height="576"
                    alt={coverImage.alt || post.title}
                  />
                </picture>
              ) : (
                <picture>
                  <source srcSet={noImg620.src} media="(max-width: 601px)" />
                  <source srcSet={noImg1024.src} />
                  <img 
                    className="nolazy" 
                    src={noImg1024.src} 
                    width="1024" 
                    height="576" 
                    alt={post.title}
                  />
                </picture>
              )}
            </Link>
            
            {photoCredit && (
              <div className="top-photo-credit absolute photo-box vcenter">
                {photoCredit}
              </div>
            )}
          </div>
          <div className="bottom-text relative vcenter">
            <div className="cat-box">
              {categoryName || 'Uncategorized'}
            </div>
          
            <h1 className="post-title">
              <Link href={href}>{post.title}</Link>
            </h1>

            {postDescription && <p className="first-p">{postDescription}</p>}
          </div>
        </section>
      )
    }

    return (
      <section key={`${item.collection}-${item.id}`} className="first-section">
        <div className='top-img relative'>
          <Link href={href}>
            {coverImage?.originalUrl ? (
              <picture>
                <source 
                  srcSet={coverImage.firstImgVideoUrl || noImg620.src} 
                  media="(max-width: 601px)" 
                />
                <source srcSet={coverImage.firstImgUrl || coverImage.originalUrl} />
                <img
                  className="nolazy"
                  src={coverImage.firstImgUrl || coverImage.originalUrl}
                  width="1024"
                  height="576"
                  alt={coverImage.alt || post.title}
                />
              </picture>
            ) : (
              <picture>
                <source srcSet={noImg620.src} media="(max-width: 601px)" />
                <source srcSet={noImg1024.src} />
                <img 
                  className="nolazy" 
                  src={noImg1024.src} 
                  width="1024" 
                  height="576" 
                  alt={post.title}
                />
              </picture>
            )}
          </Link>
          
          {photoCredit && (
            <div className="top-photo-credit absolute photo-box vcenter">
              {photoCredit}
            </div>
          )}
        </div>
        <div className='right-panel vcenter'>
          <div className="top cat-box">
            {categoryName || 'Uncategorized'}
          </div>
          
          <h1 className="post-title">
            <Link href={href}>{post.title}</Link>
          </h1>

          {postDescription && <p className="post-description">{postDescription}</p>}
        </div>
      </section>
    )
  }

 // Render function for right section content (2 podcast episodes + video)
const renderRightSectionItem = (items: ContentItem[], isFirstPostMajor: boolean) => {
  return (
    <section className={`media-panel relative${isFirstPostMajor ? ' major-media-panel' : ''}`}>
      {!isFirstPostMajor && <div className="blue-box media-box"></div>}
      {items.map(item => {
        if (item.collection === 'episode') {
          const episode = item as EpisodeWithCollection
          const baseUrl = episode.podcast_shows && typeof episode.podcast_shows === 'object' && episode.podcast_shows.domain
            ? `http://${episode.podcast_shows.domain}` 
            : ''
          const href = `${baseUrl}:3000/episode/${episode.slug || 'no-slug'}`
          
          return (
            <div key={`${item.collection}-${item.id}`} className="media relative">
              <div className='right-panel vcenter'>
                <div className="top cat-box">Episode</div>
                <h2 className="post-title">
                  <Link href={href}>{episode.title}</Link>
                </h2>
              </div>
              <div className='top-img relative'>
                <Link href={href}>
                  <img 
                    className="nolazy" 
                    src={noImgMedia.src} 
                    width="600" 
                    height="450" 
                    alt={episode.title}
                  />
                </Link>
              </div>
            </div>
          )
        } else {
          const post = item as PostWithCollection
          const categoryName = getCategoryName(post.category)
          const coverImage = getCoverImage(post.postSettings) as { 
            originalUrl: string; 
            firstImgUrl?: string; 
            firstImgVideoUrl?: string;
            alt?: string 
          } | null
          
          const photoCredit = coverImage && typeof coverImage === 'object' && 'credit' in coverImage 
            ? (coverImage as any).credit 
            : null
          
          const href = `/video/${post.slug || 'no-slug'}`
          
          return (
            <div key={`${item.collection}-${item.id}`} className="media relative">
              <div className='right-panel vcenter'>
                <div className="top cat-box">
                  {categoryName || 'Uncategorized'}
                </div>
                
                <h2 className="post-title">
                  <Link href={href}>{post.title}</Link>
                </h2>
              </div>
              <div className='top-img relative'>
                <Link href={href}>
                  {coverImage?.originalUrl ? (
                    <picture>
                      <source 
                        srcSet={coverImage.firstImgVideoUrl || noImg620.src} 
                        media="(max-width: 601px)" 
                      />
                      <source srcSet={coverImage.firstImgUrl || coverImage.originalUrl} />
                      <img
                        className="nolazy"
                        src={coverImage.firstImgUrl || coverImage.originalUrl}
                        width="1024"
                        height="576"
                        alt={coverImage.alt || post.title}
                      />
                    </picture>
                  ) : (
                    <picture>
                      <source srcSet={noImg620.src} media="(max-width: 601px)" />
                      <source srcSet={noImg1024.src} />
                      <img 
                        className="nolazy" 
                        src={noImg1024.src} 
                        width="1024" 
                        height="576" 
                        alt={post.title}
                      />
                    </picture>
                  )}
                </Link>
              </div>
            </div>
          )
        }
      })}
    </section>
  )
}

  // Regular render function for remaining posts and galleries (text links)
  const renderContentItem = (item: ContentItem) => {
    const isEpisode = item.collection === 'episode'
    const isGallery = item.collection === 'gallery'
    const episode = isEpisode ? (item as EpisodeWithCollection) : null
    const gallery = isGallery ? (item as GalleryWithCollection) : null
    const post = !isEpisode && !isGallery ? (item as PostWithCollection) : null
    
    // Get category name - only posts have categories
    const categoryName = !isEpisode && !isGallery && post?.category
      ? getCategoryName(post.category)
      : null
    
    // Get image count for galleries
    const imageCount = isGallery ? getGalleryImageCount(gallery?.blockGallery) : 0
    
    // Get publish date - check publishDate first, then past-setDate, then createdAt
    const publishDate = post?.publishDate || post?.['past-setDate'] || gallery?.publishDate || gallery?.['past-setDate'] || item.createdAt
    const formattedDate = publishDate 
      ? (() => {
          const date = new Date(publishDate);
          const dateStr = date.toLocaleDateString('en-US', { 
            month: 'long', 
            day: 'numeric', 
            year: 'numeric'
          });
          const timeStr = date.toLocaleTimeString('en-US', { 
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          });
          return `${dateStr} - ${timeStr} CT`;
        })()
      : null
    
    const baseUrl = episode?.podcast_shows && typeof episode.podcast_shows === 'object' && episode.podcast_shows.domain
      ? `http://${episode.podcast_shows.domain}` 
      : ''
    
    const coverImage = isGallery 
      ? getGalleryCoverImage(gallery?.blockGallery) as { 
          originalUrl: string; 
          firstImgUrl?: string; 
          firstImgVideoUrl?: string;
          thumbnailUrl?: string;
          alt?: string 
        } | null
      : getCoverImage(post?.postSettings) as { 
          originalUrl: string; 
          firstImgUrl?: string; 
          firstImgVideoUrl?: string;
          thumbnailUrl?: string;
          alt?: string 
        } | null

    const href = isEpisode 
      ? `${baseUrl}:3000/episode/${episode?.slug || 'no-slug'}`
      : isGallery
        ? `/gallery/${gallery?.slug || 'no-slug'}`
        : isVideoPost(post!) 
          ? `/video/${post?.slug || 'no-slug'}` 
          : (() => {
              const postType = getPostType(post?.postSettings)
              return postType === 'major'
                ? `/post/main/${post?.slug || 'no-slug'}`
                : `/post/${post?.slug || 'no-slug'}`
            })()
    
    const isVideo = !isEpisode && !isGallery && isVideoPost(post!)
    
    return (
      <article key={`${item.collection}-${item.id}`} className='post'>
        <div className='img-left'>
          {coverImage?.originalUrl ? (
            <img
              className="nolazy"
              src={coverImage.thumbnailUrl || coverImage.originalUrl}
              width="1024"
              height="576"
              alt={coverImage.alt || item.title || 'Cover image'}
            />
          ) : (
            <img 
              className="nolazy" 
              src={noImg620.src} 
              width="1024" 
              height="576" 
              alt={item.title || 'Default image'}
            />
          )}
        </div>
        <div className='post-right vcenter'>
          {isGallery ? (
            <>
            <section className='top'>
              <span className="cat-box">Photo Gallery</span>
              <div className='pipe'>|</div>
              <div className='gallery-id'> {imageCount} {imageCount === 1 ? 'image' : 'images'}</div>
            </section>
            </>
          ) : categoryName ? (
            <span className="cat-box">{categoryName}</span>
          ) : null}
          <h2 className="post-title">
            <Link href={href}>{item.title}</Link>
          </h2>
          {formattedDate && <span className="post-date">{formattedDate}</span>}
        </div>
      </article>
    )
  }

  return (
    <>
      {/* First Query Section - Grid with Images */}
      {/* Left section - non-video post or gallery */}
      {firstQueryContent.map(renderFirstQueryItem)}
      
      {renderRightSectionItem(rightSectionContent, isFirstPostMajor)}

      {/* Remaining Posts and Galleries Section - List Format */}
      <section className='main-bottom relative'>
        <div className="blue-box"></div>
        <div className="left-panel">
          {remainingContent.map(renderContentItem)}
        </div>
      </section>
    </>
  )
}