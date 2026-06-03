// app/(openbayou)/(main)/layout.tsx
import '../style.css'
import '../fonts.css'
import '../../normalize.css'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Metadata } from 'next'
import Header from './header'
import Footer from '../footer'
import BodyWrapper from './utils/BodyWrapper'

async function getSiteData() {
  const payload = await getPayload({ config })
  
  const sites = await payload.find({
    collection: 'sites',
    where: {
      slug: {
        equals: 'openbayou'
      }
    },
    depth: 2,
    limit: 1
  })
  
  return sites.docs[0] || null
}

async function getSocialMediaData(siteId: string) {
  const payload = await getPayload({ config })
  
  const socialMedia = await payload.find({
    collection: 'social_media',
    where: {
      social_media_site: {
        contains: siteId
      }
    },
    depth: 1
  })
  
  return socialMedia.docs
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteData()
  
  if (!site) {
    return {
      title: 'Open Bayou',
      description: 'Your community news source'
    }
  }

  const siteIcon = typeof site.site_icon === 'object' && 
                   site.site_icon && 
                   typeof site.site_icon.url === 'string' 
    ? site.site_icon.url 
    : undefined

  return {
    title: {
      template: `%s | ${site.group_head_tags?.site_name || site.name}`,
      default: site.group_head_tags?.site_name || site.name
    },
    description: site.group_head_tags?.site_meta_desc || 'Your community news source',
    icons: siteIcon ? [{ url: siteIcon }] : undefined,
  }
}

export default async function OpenBayouLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const site = await getSiteData()
  
  const themeLogoUrl = typeof site?.themeLogo === 'object' && 
                     site.themeLogo && 
                     typeof site.themeLogo.url === 'string'
  ? decodeURIComponent(site.themeLogo.url)
  : null

  const headerMenuItems = site?.group_headers?.main_header_menu || []
  const socialMediaItems = site?.id ? await getSocialMediaData(site.id) : []
  
  return (
    <html lang="en">
      <body>
        <BodyWrapper />
        <Header 
          siteName={site?.name}
          logoUrl={themeLogoUrl}
          headerMenuItems={headerMenuItems}
        />
        
        <main className="overflow relative contain">
          {children}
        </main>
        
        <Footer
          logoUrl={themeLogoUrl}
          copyright={site?.copyright}
          copyrightAutoYear={site?.copyright_auto_year}
          mailingAddress={site?.theme_mail_address}
          socialMediaItems={socialMediaItems}
        />
      </body>
    </html>
  )
}