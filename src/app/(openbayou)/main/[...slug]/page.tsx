// /app/(openbayou)/(main-topic))/page.tsx
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { renderLexicalContent } from '../../files/renderLexical'
import type { SerializedEditorState } from 'lexical'
import mjrMenu from '../../img/mjr_menu.png'
import MajorTrigger from '../utils/majorTrigger'
import Link from 'next/link'

export async function generateStaticParams() {
  const payload = await getPayload({ config })
  
  const { docs: posts } = await payload.find({
    collection: 'post',
    limit: 1000,
  })

  return posts.map((post) => {
    return {
        slug: [post.slug]  // Just return the slug directly
    }
  })
}

// Helper function to get image URL with optional size
function getImageUrl(image: any, size?: 'thumbnail' | 'first-img' | 'first-img-media' | 'xLarge'): string | null {
  // If it's just a string ID
  if (typeof image === 'string') {
    return `/api/media/file/${image}`
  }
  
  // If it's an object with sizes and a specific size is requested
  if (image?.sizes && size && image.sizes[size]?.url) {
    return image.sizes[size].url
  }
  
  // If it's an object with sizes and a specific size is requested (using filename)
  if (image?.sizes && size && image.sizes[size]?.filename) {
    return `/media/${image.sizes[size].filename}`
  }
  
  // Fall back to the original image URL
  if (image?.url && typeof image.url === 'string') {
    return image.url
  }
  
  // Fall back to the original image filename
  if (image?.filename && typeof image.filename === 'string') {
    return `/media/${image.filename}`
  }
  
  return null
}

export default async function PostPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const resolvedParams = await params

  // Extract slug - it should be the first (and only) element now
  const actualSlug = resolvedParams.slug[0]
  
  const payload = await getPayload({ config })

  try {
    const posts = await payload.find({
      collection: 'post',
      where: {
        slug: {
          equals: actualSlug
        }
      },
      limit: 1,
      depth: 2
    })

    const post = posts.docs[0]
    if (!post) return notFound()

    // Fetch themeLogo from sites collection with depth: 2 to populate relationships
    const { docs: sites } = await payload.find({
      collection: 'sites',
      where: {
        slug: {
          equals: 'openbayou' // Match your site slug
        }
      },
      depth: 2, // Important! This populates the themeLogo relationship
      limit: 1,
    })
    
    const site = sites[0]
    
    
    // Extract themeLogo URL the same way as in layout
    const themeLogoUrl = typeof site?.themeLogo === 'object' && 
                         site.themeLogo && 
                         typeof site.themeLogo.url === 'string'
      ? decodeURIComponent(site.themeLogo.url)
      : null

    const postSettings = post.postSettings?.[0]
    const coverImage = postSettings?.cover_image

    const publishDate = post.publishDate || post['past-setDate'] || post.createdAt
    
    const formattedDate = publishDate 
      ? new Date(publishDate).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      : null

    const formattedTime = publishDate
      ? new Date(publishDate).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        })
      : null

    const author = typeof post.author === 'object' && post.author !== null
      ? post.author.user_name
      : null

    const category = typeof post.category === 'object' && post.category !== null
      ? post.category.category_name
      : null

    // Get cover image URL (xLarge size, or fallback to original)
    const coverImageUrl = coverImage 
      ? (getImageUrl(coverImage, 'xLarge') || getImageUrl(coverImage))
      : null

    // Extract image metadata
    const coverImageAlt = typeof coverImage === 'object' && coverImage?.alt 
      ? coverImage.alt 
      : post.title || 'Cover image'
    
    const coverImageDescription = typeof coverImage === 'object' && coverImage?.description
      ? coverImage.description
      : null
    
    const coverImageCredit = typeof coverImage === 'object' && coverImage?.credit
      ? coverImage.credit
      : null

    return (
      <>
        <section className="major-top relative">
          <div className='img-logo absolute'>
            {themeLogoUrl && (
            <Link className='img-logo-major' href="/">
              <img 
                src={themeLogoUrl} 
                alt={site?.name || 'Logo'}
              />
            </Link>
            )}
            <MajorTrigger 
              src={mjrMenu.src} 
              alt="Major menu"
            />
          </div>
          <div className='major-post-img'>
            <div className='mask absolute'></div>
            <img src={coverImageUrl || ''} alt={coverImageAlt} />
            <div className='major-title-wrap contain absolute'>
              <div className='title-contain'>
            <h1 className='major-title'>{post.title}</h1>
            </div>
            </div>
          </div> 
        </section>
        {(coverImageDescription || coverImageCredit) && (
                <div className='major-img-desc single-img-desc'>
                  {coverImageDescription} – Image credit: {coverImageCredit}
                </div>
              )}
        <section className='post-content'>
          <div className='margin-right'>
            <section className='section-top'> 
              <div className='box-id'>
                {category}
              </div>
              <div className="section-author">
                {author && `By ${author}`}
                {author && formattedDate && ' on '}
                {formattedDate}
                {formattedTime && ` / ${formattedTime}` } CT
              </div>
            </section>
            <section className='major-post-content'>
              {post.content && renderLexicalContent(post.content as SerializedEditorState)}
            </section>
          </div>
        </section>
      </>
    )
  } catch (error) {
    console.error('Error fetching post:', error)
    return notFound()
  }
}