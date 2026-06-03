// app/(openbayou)/footer.tsx
import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import footertwitter from './img/twitter.svg'
import footerdiscord from './img/discord.svg'
import footerfacebook from './img/facebook.svg'
import footerinstagram from './img/instagram.svg'
import footertiktok from './img/tiktok.svg'
import footertwitch from './img/twitch.svg'
import footeryoutube from './img/youtube.svg'
import footersoundcloud from './img/soundcloud.svg'
import footermedium from './img/medium.svg'
import footervimeo from './img/vimeo.svg'
import footerpaypal from './img/paypal.svg'
import footerpatreon from './img/patreon.svg'
import footerlinkedin from './img/linkedin.svg'
import footergithub from './img/github.svg'
import footersnapchat from './img/snapchat.svg'
import footerreddit from './img/reddit.svg'
import footerdailymotion from './img/dailymotion.svg'

interface SocialMediaItem {
  id: string
  main_social_providers?: 
    | "twitter" 
    | "discord" 
    | "facebook" 
    | "instagram" 
    | "tiktok" 
    | "twitch" 
    | "youtube" 
    | "soundcloud" 
    | "medium" 
    | "vimeo" 
    | "paypal" 
    | "patreon" 
    | "linkedin" 
    | "github" 
    | "snapchat" 
    | "reddit" 
    | "dailymotion" 
    | null
  [key: string]: any
}

interface FooterProps {
  logoUrl?: string | null
  copyright?: string | null
  copyrightAutoYear?: boolean | null
  mailingAddress?: string | null
  socialMediaItems?: SocialMediaItem[]
}

export default function Footer({
  logoUrl,
  copyright,
  copyrightAutoYear,
  mailingAddress,
  socialMediaItems = []
}: FooterProps) {
  // Generate copyright text
  const getCopyrightText = () => {
    const currentYear = new Date().getFullYear()
    
    if (!copyright) {
      return `© ${currentYear}`
    }
    
    if (copyrightAutoYear) {
      // If start year is same as current year, show only current year
      if (copyright === currentYear.toString()) {
        return `© ${currentYear}`
      }
      // Otherwise show range
      return `© ${copyright}-${currentYear}`
    }
    
    // Just show the copyright year as-is
    return `© ${copyright}`
  }

  // Generate social media URL based on provider and username
  const getSocialMediaUrl = (item: SocialMediaItem) => {
    const provider = item.main_social_providers
    if (!provider) return null

    const username = item[`social_${provider}`]
    if (!username) return null

    const urlMap: { [key: string]: string } = {
      twitter: `https://twitter.com/${username}`,
      discord: `https://discord.gg/${username}`,
      facebook: `https://facebook.com/${username}`,
      instagram: `https://instagram.com/${username}`,
      tiktok: `https://tiktok.com/@${username}`,
      twitch: `https://twitch.tv/${username}`,
      youtube: `https://youtube.com/@${username}`,
      soundcloud: `https://soundcloud.com/${username}`,
      medium: `https://medium.com/@${username}`,
      vimeo: `https://vimeo.com/${username}`,
      paypal: `https://paypal.me/${username}`,
      patreon: `https://patreon.com/${username}`,
      linkedin: `https://linkedin.com/in/${username}`,
      github: `https://github.com/${username}`,
      snapchat: `https://snapchat.com/add/${username}`,
      reddit: `https://reddit.com/u/${username}`,
      dailymotion: `https://dailymotion.com/${username}`,
    }

    return urlMap[provider] || null
  }

  // Get icon import for social media provider
  const getSocialIcon = (provider: string) => {
    const iconMap: { [key: string]: any } = {
      twitter: footertwitter,
      discord: footerdiscord,
      facebook: footerfacebook,
      instagram: footerinstagram,
      tiktok: footertiktok,
      twitch: footertwitch,
      youtube: footeryoutube,
      soundcloud: footersoundcloud,
      medium: footermedium,
      vimeo: footervimeo,
      paypal: footerpaypal,
      patreon: footerpatreon,
      linkedin: footerlinkedin,
      github: footergithub,
      snapchat: footersnapchat,
      reddit: footerreddit,
      dailymotion: footerdailymotion,
    }
    return iconMap[provider] || null
  }

  // Get display name for social media provider
  const getProviderName = (provider: string) => {
    const nameMap: { [key: string]: string } = {
      twitter: 'Twitter/X',
      discord: 'Discord',
      facebook: 'Facebook',
      instagram: 'Instagram',
      tiktok: 'TikTok',
      twitch: 'Twitch',
      youtube: 'YouTube',
      soundcloud: 'SoundCloud',
      medium: 'Medium',
      vimeo: 'Vimeo',
      paypal: 'PayPal',
      patreon: 'Patreon',
      linkedin: 'LinkedIn',
      github: 'GitHub',
      snapchat: 'Snapchat',
      reddit: 'Reddit',
      dailymotion: 'Dailymotion',
    }
    return nameMap[provider] || provider
  }

  return (
    <footer className="footer">
      <div className="footer-contain">
        <div className="footer-info">
          {logoUrl && (
            <div className="logo-left vcenter">
              <Link href="/">
                <Image
                  src={logoUrl}
                  alt="Logo"
                  width={150}
                  height={50}
                  style={{ objectFit: 'contain' }}
                />
              </Link>
            </div>
          )}
          
          <div className="id-right vcenter">
            <div className="footer-copyright">{getCopyrightText()} OpenBayou. All rights reserved.</div>
            {mailingAddress && (
              <address className="footer-address">
                Mailing address:
                <br />
                {mailingAddress.replace(/\n/g, ', ')}
              </address>
            )}
          </div>
        </div>

        {socialMediaItems.length > 0 && (
          <div className="footer-social">
            {socialMediaItems.map((item) => {
              const url = getSocialMediaUrl(item)
              const provider = item.main_social_providers
              
              if (!url || !provider) return null
              
              const iconSrc = getSocialIcon(provider)
              
              return (
                <a
                  key={item.id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label={getProviderName(provider)}
                >
                  {iconSrc ? (
                    <Image
                      src={iconSrc}
                      alt={`${getProviderName(provider)} icon`}
                      width={24}
                      height={24}
                      className="icon"
                    />
                  ) : (
                    <span>{getProviderName(provider)}</span>
                  )}
                </a>
              )
            })}
          </div>
        )}
      </div>
    </footer>
  )
}