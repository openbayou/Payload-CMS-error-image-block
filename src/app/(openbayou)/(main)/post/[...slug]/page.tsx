// /app/(openbayou)/(main)/post/[...slug]/page.tsx
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { renderLexicalContent } from '../../../files/renderLexical'
import type { SerializedEditorState } from 'lexical'
import Script from 'next/script'

export async function generateStaticParams() {
  const payload = await getPayload({ config })

  const { docs: posts } = await payload.find({
    collection: 'post',
    limit: 1000,
  })

  return posts.map((post) => ({
    slug: [post.slug],
  }))
}

function getImageUrl(
  image: any,
  size?: 'first-img' | 'first-img-media'
): string | null {
  if (!image) return null

  if (typeof image === 'string') {
    return image.startsWith('/') ? image : `/media/${image}`
  }

  if (image?.sizes && size && image.sizes[size]?.url) {
    return image.sizes[size].url
  }

  if (image?.sizes && size && image.sizes[size]?.filename) {
    return `/media/${image.sizes[size].filename}`
  }

  if (typeof image?.url === 'string') {
    return image.url
  }

  if (typeof image?.filename === 'string') {
    return `/media/${image.filename}`
  }

  return null
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string[] }>
}) {
  const { slug } = await params
  const actualSlug = slug?.[0]

  if (!actualSlug) return notFound()

  const payload = await getPayload({ config })

  try {
    const posts = await payload.find({
      collection: 'post',
      where: {
        slug: {
          equals: actualSlug,
        },
      },
      limit: 1,
      depth: 2,
    })

    const post = posts.docs[0]
    if (!post) return notFound()

    const socialEmbeds = {
      bluesky: false,
      twitter: false,
      instagram: false,
      tiktok: false,
      threads: false,
      facebook: false,
    }

    post.content?.root?.children?.forEach((node: any) => {
      if (node.type === 'block' && node.fields?.blockType === 'block-social') {
        const platform = node.fields?.['social-network']
        if (platform === 'bluesky') socialEmbeds.bluesky = true
        if (platform === 'twitter') socialEmbeds.twitter = true
        if (platform === 'insta') socialEmbeds.instagram = true
        if (platform === 'tiktok') socialEmbeds.tiktok = true
        if (platform === 'threads') socialEmbeds.threads = true
        if (platform === 'fb') socialEmbeds.facebook = true
      }
    })

    const { docs: sites } = await payload.find({
      collection: 'sites',
      where: {
        slug: {
          equals: 'openbayou',
        },
      },
      depth: 2,
      limit: 1,
    })

    const site = sites[0]

    const themeLogoUrl =
      typeof site?.themeLogo === 'object' &&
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
          day: 'numeric',
        })
      : null

    const formattedTime = publishDate
      ? new Date(publishDate).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      : null

    const author =
      typeof post.author === 'object' && post.author !== null
        ? post.author.user_name
        : null

    const category =
      typeof post.category === 'object' && post.category !== null
        ? post.category.category_name
        : null

    const coverImageUrl = coverImage
      ? getImageUrl(coverImage, 'first-img') || getImageUrl(coverImage)
      : null

    const coverImageAlt =
      typeof coverImage === 'object' && coverImage?.alt
        ? coverImage.alt
        : post.title || 'Cover image'

    const coverImageDescription =
      typeof coverImage === 'object' && coverImage?.description
        ? coverImage.description
        : null

    const coverImageCredit =
      typeof coverImage === 'object' && coverImage?.credit
        ? coverImage.credit
        : null

    return (
      <>
        {socialEmbeds.bluesky && (
          <Script
            src="https://embed.bsky.app/static/embed.js"
            strategy="lazyOnload"
          />
        )}
        {socialEmbeds.facebook && (
          <Script
            src="https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v18.0"
            strategy="lazyOnload"
            crossOrigin="anonymous"
          />
        )}
        {socialEmbeds.twitter && (
          <Script
            src="https://platform.twitter.com/widgets.js"
            strategy="lazyOnload"
          />
        )}
        {socialEmbeds.instagram && (
          <Script
            src="https://www.instagram.com/embed.js"
            strategy="lazyOnload"
          />
        )}
        {socialEmbeds.tiktok && (
          <Script
            src="https://www.tiktok.com/embed.js"
            strategy="lazyOnload"
          />
        )}
        {socialEmbeds.threads && (
          <Script
            src="https://www.threads.net/embed.js"
            strategy="lazyOnload"
          />
        )}

        <section className="section-top">
          <div className="box-id">{category}</div>
          <h1 className="section-title">{post.title}</h1>
          <div className="section-author">
            {author && `By ${author}`}
            {author && formattedDate && ' on '}
            {formattedDate}
            {formattedTime && ` / ${formattedTime}`} CT
          </div>
        </section>

        <section className="section-content">
          {coverImageUrl && (
            <div className="cover-image">
              <img src={coverImageUrl} alt={coverImageAlt} />
            </div>
          )}

          {(coverImageDescription || coverImageCredit) && (
            <div className="single-img-desc cover_img_desc">
              {coverImageDescription} – Image credit: {coverImageCredit}
            </div>
          )}

          <div className="post-content">
            {post.content &&
              renderLexicalContent(post.content as SerializedEditorState)}
          </div>
        </section>
      </>
    )
  } catch (error) {
    console.error('Error fetching post:', error)
    return notFound()
  }
}