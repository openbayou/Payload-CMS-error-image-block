import type { CollectionConfig } from 'payload'

const isSuperAdmin = (user: any): boolean => {
  return user?.roles?.includes('super-admin') || false;
};

export const Social_media: CollectionConfig = {
  slug: 'social_media',
  admin: {
    group: 'Admin',
    useAsTitle: 'title', // Use the computed title field
  },
  labels: {
    singular: 'social media account',
    plural: 'Social media',
  },
  access: {
    read: () => true,
    update: ({ req }) => {
      // Check if user exists
      if (!req.user) return false;
      
      // Check if user has super-admin role
      return isSuperAdmin(req.user);
    }
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      admin: {
        hidden: true, // Hide from the admin form since it's computed
      },
      hooks: {
        beforeChange: [
          ({ data }) => {
            const provider = data?.main_social_providers;
            if (!provider) return 'New Social Media Account';
            
            const username = data?.[`social_${provider}`];
            
            const providerOptions: { [key: string]: string } = {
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
            
            const providerLabel = providerOptions[provider] || provider;
            
            return username ? `${providerLabel} - ${username}` : providerLabel;
          }
        ]
      }
    },
    {
      name: 'main_social_providers', // required
      type: 'select', // required
      label: 'Social media network',
      hasMany: false,
      admin: {
        isClearable: true,
        isSortable: true, // use mouse to drag and drop different values, and sort them according to your choice
      },
      options: [
        {
          label: 'Twitter/X',
          value: 'twitter',
        },
        {
          label: 'Discord',
          value: 'discord',
        },
        {
          label: 'Facebook',
          value: 'facebook',
        },
        {
          label: 'Instagram',
          value: 'instagram',
        },
        {
          label: 'TikTok',
          value: 'tiktok',
        },
        {
          label: 'Twitch',
          value: 'twitch',
        },
        {
          label: 'YouTube',
          value: 'youtube',
        },
        {
          label: 'SoundCloud',
          value: 'soundcloud',
        },
        {
          label: 'Medium',
          value: 'medium',
        },
        {
          label: 'Vimeo',
          value: 'vimeo',
        },
        {
          label: 'PayPal',
          value: 'paypal',
        },
        {
          label: 'Patreon',
          value: 'patreon',
        },
        {
          label: 'LinkedIn',
          value: 'linkedin',
        },
        {
          label: 'GitHub',
          value: 'github',
        },
        {
          label: 'Snapchat',
          value: 'snapchat',
        },
        {
          label: 'Reddit',
          value: 'reddit',
        },
        {
          label: 'Dailymotion',
          value: 'dailymotion',
        },
      ] 
    },
    {
      name: 'social_twitter',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'twitter',
      },
    },
    {
      name: 'social_discord',
      label: 'Invite code',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'discord',
      },
    },
    {
      name: 'social_facebook',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'facebook',
      },
    },
    {
      name: 'social_instagram',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'instagram',
      },
    },
    {
      name: 'social_tiktok',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'tiktok',
      },
    },
    {
      name: 'social_twitch',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'twitch',
      },
    },
    {
      name: 'social_youtube',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'youtube',
      },
    },
    {
      name: 'social_soundcloud',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'soundcloud',
      },
    },
    {
      name: 'social_medium',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'medium',
      },
    },
    {
      name: 'social_vimeo',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'vimeo',
      },
    },
    {
      name: 'social_paypal',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'paypal',
      },
    },
    {
      name: 'social_patreon',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'patreon',
      },
    },
    {
      name: 'social_linkedin',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'linkedin',
      },
    },
    {
      name: 'social_github',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'github',
      },
    },
    {
      name: 'social_snapchat',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'snapchat',
      },
    },
    {
      name: 'social_reddit',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'reddit',
      },
    },
    {
      name: 'social_dailymotion',
      label: 'Username',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.main_social_providers === 'dailymotion',
      },
    },
    {
      name: 'social_media_site',
      type: 'relationship',
      label: 'Which sites',
      relationTo: 'sites',
      hasMany: true,
      admin: {
        allowCreate: false,
        condition: (data) => {
          return data.main_social_providers && data.main_social_providers.length > 0;
        }
      }
    }
  ]
}

export default Social_media