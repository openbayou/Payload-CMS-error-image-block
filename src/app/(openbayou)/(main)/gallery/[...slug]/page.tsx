// /app/(openbayou)/gallery/[...slug]/page.tsx
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { GalleryCarousel } from '../../../files/renderGallery'

export async function generateStaticParams() {
  const payload = await getPayload({ config })
  
  const { docs: posts } = await payload.find({
    collection: 'gallery',
    limit: 1000,
  })

  return posts.map((post) => {
    return {
        slug: [post.slug]
    }
  })
}

// Helper function to get image URL with optional size
function getImageUrl(image: any, size?: 'first-img' | 'first-img-media'): string | null {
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
      collection: 'gallery',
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

    // Use past-setDate or createdAt for gallery items (no publishDate field in Gallery)
    const publishDate = post['past-setDate'] || post.createdAt
    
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

    // Extract gallery block data
    const galleryBlock = post.blockGallery && post.blockGallery.length > 0 
      ? post.blockGallery[0] 
      : null

   // Process gallery images for the carousel
const galleryImages = galleryBlock?.gallery 
  ? galleryBlock.gallery
      .map((image: any) => {
        // Handle both string IDs and populated image objects
        if (typeof image === 'string') {
          return {
            id: image,
            url: `/api/media/file/${image}`,
            alt: 'Gallery image'
          }
        }
        
        // Handle populated image objects - USE 'first-img' size
        const imageUrl = getImageUrl(image, 'first-img')
        if (!imageUrl) return null // Return null if no URL
        
        return {
          id: image.id || image._id,
          url: imageUrl,
          alt: image.alt || image.filename || 'Gallery image',
          width: image.width,
          height: image.height,
          filename: image.filename,
          description: image.description || null,
          credit: image.credit || null
        }
      })
      .filter((img: any): img is NonNullable<typeof img> => img !== null) // Filter out nulls with type guard
  : []

    return (
      <>
            <section className='section-right'> 
              <section className='section-top'>
              <div className='box-id'>
                Photo gallery <div className='pipe'>|</div><span className='gallery-id'>{galleryImages.length} {galleryImages.length === 1 ? 'image' : 'images'}</span>              
              </div>
              <h1 className="post-title">{post.title}</h1>
              <div className="section-top section-author">
                {author && `By ${author}`}
                {author && formattedDate && ' on '}
                {formattedDate}
                {formattedTime && ` / ${formattedTime}` } CT
              </div>
              {/* Gallery description */}
              {post.galleryDesc && (
                <div className='gallery-description'>
                  {post.galleryDesc}
                </div>
              )}
              </section>
            </section>
            
            <section className="section-content">
              {/* Gallery Carousel */}
              {galleryImages.length > 0 ? (
                <div className="gallery-carousel-wrapper">
                  <GalleryCarousel
                    images={galleryImages}
                    showControls={true}
                  />
                </div>
              ) : (
                <div className="no-gallery">
                  <p>No images in this gallery</p>
                </div>
              )}
            
            </section>
      </>
    )
  } catch (error) {
    console.error('Error fetching post:', error)
    return notFound()
  }
}