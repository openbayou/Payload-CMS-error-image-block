import { getPayload } from 'payload'
import config from '@/payload.config'

interface PageProps {
  params: Promise<{
    category: string
    slug: string
  }>
}

export default async function PodcastPost({ params }: PageProps) {
  const { category, slug } = await params
  const payload = await getPayload({ config })

  const post = await payload.find({
    collection: 'episode',
    where: {
      slug: { equals: slug },
    },
    limit: 1,
  })

  if (!post.docs.length) {
    return <div>Post not found</div>
  }

  const doc = post.docs[0]

  return (
    <article>
      <h1>{doc.title}</h1>
      <p>Category: {category}</p>
      {doc.episodeNum && category === 'episode' && (
        <p>Episode {doc.episodeNum}</p>
      )}
    </article>
  )
}