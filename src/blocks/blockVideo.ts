import type { Block } from 'payload'

export const blockVideo: Block = {
  slug: 'block-video',
  interfaceName: 'blockVideo',
  labels: {
    singular: 'Video',
    plural: 'Video'
  },
  fields: [
    {
      name: 'video_provider', // required
      type: 'radio', // required
      label: 'Select provider',
      options: [
        {
          label: 'YouTube',
          value: 'provider_youtube',
        },
        {
          label: 'Twitch',
          value: 'provider_twitch',
        },
        {
          label: 'Self-host video',
          value: 'provider_self_host',
        },
        {
          label: 'Other',
          value: 'provider_other',
        },
      ],
      admin: {
        className: 'video-provider',
        layout: 'vertical',
      },
    },
    // YouTube
    {
      name: 'youtube_url', // required
      type: 'text', // required
      label: 'YouTube URL',
      admin: {
        className: 'youtube-url',
        components: {
          // Use a string path instead of an import
          afterInput: ['@/components/blockVideo#YouTubeDataFetcher']
        },
        condition: (_, siblingData) => {
          return siblingData.video_provider === 'provider_youtube';
        }
      },
    },
    {
      name: 'youtube_title', // required
      type: 'text', // required
      label: 'Title',
      admin: {
        className: 'block-video-title',
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        }
      }
    },
    {
      name: 'youtube_desc', // required
      type: 'textarea', // required
      label: 'Description',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        },
        rows: 6
      }
    },
    {
      name: 'youtube_embed', // required
      type: 'text', // required
      label: 'YouTube embed code',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        }
      }
    },
    {
      name: 'youtube_short', // required
      type: 'checkbox', // required
      label: 'Video is a short',
      admin: {
        className: 'youtube-checkbox',
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        }
      }
    },
    {
      name: 'youtube_sd', // required
      type: 'checkbox', // required
      label: 'Video is in SD/4:3 format',
      admin: {
        className: 'youtube-checkbox',
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        }
      }
    },
    {
      name: 'youtube_start_end', // required
      type: 'checkbox', // required
      label: 'Set specific times',
      admin: {
        className: 'youtube-checkbox-end',
        condition: (data, siblingData) => {
          return siblingData?.youtube_url && siblingData.youtube_url.trim() !== '';
        }
      }
    },
    {
      name: 'yt_preview', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.youtube_start_end === true;
        },
        components: {
          Field: '@/components/blockVideo#YouTubePreview',
        },
      },
    },
    // Twitch
    {
      name: 'twitch_url', // required
      type: 'text', // required
      label: 'Twitch URL',
      admin: {
        className: 'twitch-url',
        condition: (_, siblingData) => {
          return siblingData.video_provider === 'provider_twitch';
        },
        components: {
          afterInput: ['@/components/blockVideo#TwitchAuth']
        }
      },
    },
    {
      name: 'twitch_embed', // required
      type: 'text', // required
      label: 'Twitch ID/embed',
      admin: {
        className: 'block-video-title',
        condition: (data, siblingData) => {
          return siblingData?.twitch_url && siblingData.twitch_url.trim() !== '';
        }
      }
    },
    {
      name: 'twitch_title', // required
      type: 'text', // required
      label: 'Title',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.twitch_url && siblingData.twitch_url.trim() !== '';
        }
      }
    },
    {
      name: 'twitch_desc', // required
      type: 'textarea', // required
      label: 'Description',
      admin: {
        rows: 6,
        condition: (data, siblingData) => {
          return siblingData?.twitch_url && siblingData.twitch_url.trim() !== '';
        }
      }
    },
    // Self-host video
    {
      type: 'upload',
      name: 'video-self-host',
      label: false,
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'the-rest',
        condition: (_, siblingData) => {
          return siblingData.video_provider === 'provider_self_host';
        }
      }
    },
    // Other embed code
    {
      name: 'other_embed', // required
      type: 'textarea', // required
      label: 'Other',
      admin: {
        className: 'the-rest',
        rows: 6,
        condition: (_, siblingData) => {
          return siblingData.video_provider === 'provider_other';
        }
      }
    },
    // YouTube Row
    {
      type: 'row', // creates a horizontal layout
      fields: [
        {
          name: 'yt_start',
          label: 'Start time',
          type: 'number',
          admin: {
            className: 'yt-start',
            width: '49.3%'
          }
        },
        {
          name: 'yt_end',
          label: 'End time',
          type: 'number',
          admin: {
            width: '49.4%'
          }
        }
      ],
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.youtube_start_end === true;
        }
      }
    },
    // Reset
    {
      name: 'video_reset', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => {
          return (siblingData?.youtube_url && siblingData.youtube_url.trim() !== '') || 
                 (siblingData?.twitch_url && siblingData.twitch_url.trim() !== '') ||
                 (siblingData?.other_embed && siblingData.other_embed.trim() !== '') ||
                 siblingData['video-self-host'];  // Just check if the upload field has a value
        },
        components: {
          Field: '@/components/blockVideo#VideoReset',
        },
      },
    }
  ]
}