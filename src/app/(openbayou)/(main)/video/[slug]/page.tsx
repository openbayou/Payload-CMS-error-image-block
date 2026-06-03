// /app/(openbayou)/post/[slug]/page.tsx
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'

export async function generateStaticParams() {
  const payload = await getPayload({ config })
  
  const { docs: posts } = await payload.find({
    collection: 'post',
    limit: 1000, // Adjust as needed
  })

  return posts.map((post) => ({
    slug: post.slug,
  }))
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const payload = await getPayload({ config })

  try {
    // Query by slug instead of ID
    const posts = await payload.find({
      collection: 'post',
      where: {
        slug: {
          equals: resolvedParams.slug
        }
      },
      limit: 1
    })

    const post = posts.docs[0]
    if (!post) return notFound()

    return (
      <article>
        <h1>{post.title}</h1>
        <div className="post-content">
          {post.content && <RichText data={post.content} />}
        </div>
      </article>
    )
  } catch (error) {
    console.error('Error fetching post:', error)
    return notFound()
  }
}