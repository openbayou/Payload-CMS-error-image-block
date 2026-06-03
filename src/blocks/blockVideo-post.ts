import type { Block } from 'payload'

export const blockVideoPost: Block = {
    slug: 'block-video-post',
    interfaceName: 'blockVideo',
    labels: {
        singular: 'Video - post only',
        plural: 'Video - post only'
    },
    fields: [
    {
        name: 'post_video_provider', // required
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
            label: 'Video (self-host)',
            value: 'provider_video',
            },
        ],
        admin: {
            components:{
                afterInput: ['@/components/blockVideo-post#AutoRemoveBlock']
            },
            className: 'video-provider',
            layout: 'vertical',
        },
    },
    // YouTube
    {
        name: 'post_youtube_url', // required
        type: 'text', // required
        label: 'YouTube URL',
        admin: {
            className: 'youtube-url',
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#YouTubeDataFetcher']
            },
            condition: (_, siblingData) => {
                return siblingData.post_video_provider === 'provider_youtube';
            }
        }
    },
    {
        name: 'post_youtube_title', // required
        type: 'text', // required
        label: 'Title',
        admin: {
            className: 'block-video-title',
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#SimpleCopyTitle']
            },
            condition: (data, siblingData) => {
                return siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '';
            }
        }
    },
    {
        name: 'post_youtube_desc', // required
        type: 'textarea', // required
        label: 'Description',
        admin: {
            condition: (data, siblingData) => {
                return siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '';
            },
            rows: 6
        }
    },
    {
        name: 'post_youtube_embed', // required
        type: 'text', // required
        label: 'YouTube embed code',
        admin: {
            condition: (data, siblingData) => {
                return siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '';
            },
        }
    },
    {
        name: 'post_youtube_imgalt', // required
        type: 'text', // required
        label: 'Img alt text',
        admin: {
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#VideoAltTagUpdater']
            },
            condition: (data, siblingData) => {
                return siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '';
            },
        }
    },
    {
        type: 'upload',
        name: 'post_youtube_image',
        label: false,
        relationTo: 'media',
        hasMany: false,
        admin: {
            condition: (data, siblingData) => {
                return siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '';
            },
            className: 'post-video-img',
        }
    },
    // Twitch
    {
        name: 'post_twitch_url', // required
        type: 'text', // required
        label: 'Twitch URL',
        admin: {
            className: 'twitch-url',
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#TwitchAuthComponent']
            },
            condition: (_, siblingData) => {
                return siblingData.post_video_provider === 'provider_twitch';
            }
        },
    },
    {
        name: 'post_twitch_embed', // required
        type: 'text', // required
        label: 'Twitch ID/embed',
        admin: {
            className: 'block-video-title',
            condition: (data, siblingData) => {
                return siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '';
            },
        }
    },
    {
        name: 'post_twitch_title', // required
        type: 'text', // required
        label: 'Title',
        admin: {
            className: 'block-video-title',
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#SimpleCopyTitle']
            },
            condition: (data, siblingData) => {
                return siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '';
            },
        }
    },
    {
        name: 'post_twitch_desc', // required
        type: 'textarea', // required
        label: 'Description',
        admin: {
            rows: 6,
            condition: (data, siblingData) => {
                return siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '';
            },
        }
    },
    {
        name: 'post_twitch_imgalt', // required
        type: 'text', // required
        label: 'Img alt text',
        admin: {
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#VideoAltTagUpdater']
            },
            condition: (data, siblingData) => {
                return siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '';
            },
        }
    },
    {
        type: 'upload',
        name: 'post_twitch_image',
        label: false,
        relationTo: 'media',
        hasMany: false,
        admin: {
            condition: (data, siblingData) => {
                return siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '';
            },
            className: 'post-video-img',
        }
    },
    // Self-host
    {
        type: 'upload',
        name: 'post_selfhost-video',
        label: false,
        relationTo: 'media',
        hasMany: false,
        admin: {
            condition: (_, siblingData) => {
                return siblingData.post_video_provider === 'provider_video';
            },
            className: 'video-selfhost',
        }
    },
    {
        name: 'post_selfhost_title', // required
        type: 'text', // required
        label: 'Title',
        admin: {
            className: 'block-video-title',
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockVideo-post#SimpleCopyTitle']
            },
            condition: (data, siblingData) => {
                return siblingData['post_selfhost-video'];  // Just check if the upload field has a value
            },
        }
    },
    {
        name: 'post_selfhost_desc', // required
        type: 'textarea', // required
        label: 'Description',
        admin: {
            rows: 6,
            condition: (data, siblingData) => {
                return siblingData['post_selfhost-video'];  // Just check if the upload field has a value
            },
        }
    },
    {
        name: 'post_selfhost_imgalt', // required
        type: 'text', // required
        label: 'Img alt text',
        admin: {
            condition: (data, siblingData) => {
                return siblingData['post_selfhost-video'];  // Just check if the upload field has a value
            },
        }
    },
    {
        name: 'video_reset', // required
        type: 'ui', // required
        admin: {
          condition: (data, siblingData) => {
            return (siblingData?.post_youtube_url && siblingData.post_youtube_url.trim() !== '') || 
                   (siblingData?.post_twitch_url && siblingData.post_twitch_url.trim() !== '') ||
                   (siblingData['post_selfhost-video']);  // Just check if the upload field has a value

          },
          components: {
            Field: '@/components/blockVideo-post#ResetVideoPost',
          },
        },
      },
    ]
}