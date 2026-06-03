// app/(sites)/(podcast)/page.tsx
import { headers } from 'next/headers'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Metadata } from 'next'

// Function to get site data for metadata
async function getSiteData() {
  const headersList = await headers()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const fullHostname = headersList.get('host')
  const hostname = fullHostname?.split(':')[0]

  if (!hostname) return null

  const sites = await payload.find({
    collection: 'sites',
    where: { 
      and: [
        { domain: { equals: hostname } },
        { website_type: { equals: 'podcast' } }
      ]
    },
    limit: 1,
  })

  return sites.docs[0] || null
}

// Generate metadata for the podcast page
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteData()
  
  if (!site) {
    return {
      title: 'Podcast',
      description: 'Podcast episodes'
    }
  }

  let title = 'Podcast'
  let description = 'Podcast episodes'
    
  // Extract title and description for podcast sites
  if (site.website_type === 'podcast' && site.website_settings) {
    title = site.website_settings['website_site_name'] || title
    description = site.website_settings['website_meta_desc'] || description
  }

  const iconUrl = site.website_settings?.site_icon && 
    typeof site.website_settings.site_icon === 'object' && 
    site.website_settings.site_icon.url ? 
    site.website_settings.site_icon.url : null;

  return {
    title,
    description,
    ...(iconUrl && {
      icons: {
        icon: iconUrl
      }
    })
  }
}

export default async function PodcastPage() {
  const headersList = await headers()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const fullHostname = headersList.get('host')
  const hostname = fullHostname?.split(':')[0]

  let currentSiteId: string | null = null
  if (hostname) {
    const sites = await payload.find({
      collection: 'sites',
      where: { domain: { equals: hostname } },
      limit: 1,
    })
    currentSiteId = sites.docs[0]?.id
  }

  const episodes = await payload.find({
    collection: 'episode',
    limit: 10,
    sort: '-createdAt',
    depth: 2, // 👈 expand relationships (so category comes populated)
    where: {
      ...(currentSiteId && { podcast_shows: { equals: currentSiteId } }),
      post_status: { equals: 'publish' },
    },
  })

function getPodcastPermalink(post: any): string {
  const categoryName =
    typeof post.podcast_show_category === 'object'
      ? post.podcast_show_category.category_name?.toLowerCase()
      : null

  if (!categoryName) return `/${post.slug}`

  switch (categoryName) {
    case 'episode':
      return `/episode/${post.slug}`
    case 'announcement':
    case 'announcements':
      return `/announcement/${post.slug}`
    case 'special':
    case 'specials':
      return `/special/${post.slug}`
    default:
      return `/${post.slug}`
  }
}

  return (
    <div className="home">
      <div className="content">
        <h1>Latest Episodes - {hostname}</h1>
        {episodes.docs.map((episode) => (
          <div key={episode.id}>
            <h2>
              <Link href={getPodcastPermalink(episode)}>
                {episode.title}
              </Link>
            </h2>
            {episode.episodeNum && <p>Episode {episode.episodeNum}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}