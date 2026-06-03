'use client'

import React from 'react'

// Import menu images
import menuTwitter from '../img/menu_twitter.png'
import menuDiscord from '../img/menu_discord.png'
import menuFacebook from '../img/menu_facebook.png'
import menuInstagram from '../img/menu_instagram.png'
import menuTiktok from '../img/menu_tiktok.png'
import menuTwitch from '../img/menu_twitch.png'
import menuYoutube from '../img/menu_youtube.png'
import menuSoundcloud from '../img/menu_soundcloud.png'
import menuMedium from '../img/menu_medium.png'
import menuVimeo from '../img/menu_vimeo.png'
import menuPaypal from '../img/menu_paypal.png'
import menuPatreon from '../img/menu_patreon.png'
import menuLinkedin from '../img/menu_linkedin.png'
import menuGithub from '../img/menu_github.png'
import menuSnapchat from '../img/menu_snapchat.png'
import menuReddit from '../img/menu_reddit.png'
import menuDailymotion from '../img/menu_dailymotion.png'

// Helper function to generate platform URLs based on your Payload CMS structure
const generatePlatformURL = (item: any) => {
  const platform = item.main_social_providers;
  
  if (!platform) return item.url || '#';
  
  // Get the username from the corresponding social_{platform} field
  const username = item[`social_${platform}`];
  
  if (!username) return item.url || '#';
  
  const platformURLs: { [key: string]: string } = {
    twitter: `https://twitter.com/${username}`,
    discord: `https://discord.gg/${username}`, // Discord uses invite codes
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
  };

  return platformURLs[platform] || item.url || '#';
};

// Helper function to get platform display name (for alt text and title)
const getPlatformDisplayName = (item: any) => {
  const platformLabels: { [key: string]: string } = {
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
  };

  return platformLabels[item.main_social_providers] || item.title || item.main_social_providers || 'Social';
};

// Helper function to get the menu image
const getMenuImage = (item: any) => {
  const platform = item.main_social_providers;
  if (!platform) return null;
  
  const imageMap: { [key: string]: any } = {
    twitter: menuTwitter,
    discord: menuDiscord,
    facebook: menuFacebook,
    instagram: menuInstagram,
    tiktok: menuTiktok,
    twitch: menuTwitch,
    youtube: menuYoutube,
    soundcloud: menuSoundcloud,
    medium: menuMedium,
    vimeo: menuVimeo,
    paypal: menuPaypal,
    patreon: menuPatreon,
    linkedin: menuLinkedin,
    github: menuGithub,
    snapchat: menuSnapchat,
    reddit: menuReddit,
    dailymotion: menuDailymotion,
  };
  
  return imageMap[platform] || null;
};

interface SocialMenuProps {
  headerMenuItems?: any[];
}

export default function SocialMenu({ headerMenuItems = [] }: SocialMenuProps) {
  return (
    <nav className="nav-menu">
      {headerMenuItems.length > 0 && (
        <div className="social-right">
          {headerMenuItems.map((item: any) => {
            // Generate the URL based on platform and corresponding username field
            const dynamicURL = generatePlatformURL(item);
            const displayName = getPlatformDisplayName(item);
            const menuImage = getMenuImage(item);

            return (
              <a 
                key={item.id}
                href={dynamicURL}
                className={item.main_social_providers ? `menu-${item.main_social_providers}` : ''}
                title={displayName}
              >
                {menuImage ? (
                  <img 
                    src={menuImage.src} 
                    alt={displayName}
                    className={`menu-icon ${item.main_social_providers ? `menu-${item.main_social_providers}` : ''}`}
                  />
                ) : (
                  // Fallback to text if image doesn't exist
                  displayName
                )}
              </a>
            );
          })}
        </div>
      )}
    </nav>
  )
}