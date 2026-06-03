import type { Block } from 'payload'

export const episodeSettings: Block = {
  slug: 'episodeSettings',
  interfaceName: 'episodeSettings',
  labels: {
    singular: 'Episode settings',
    plural: 'Episode settings'
  },
  fields: [
    {
      name: 'episode_host_type', // required
      type: 'radio', // required
      label: 'Episode type',
      options: [
        // required
        {
          label: 'External URL',
          value: 'external',
        },
        {
          label: 'Self-host',
          value: 'self-host',
        },
      ],
      admin: {
        layout: 'vertical',
      },
    },
    {
      name: 'externalURL', // required
      label: 'External URL',
      type: 'text', // required
      required: true,
      admin: {
        description: 'URL to episode',
        condition: (data, siblingData) => siblingData.episode_host_type === 'external',
        components: {
          // Use a string path instead of an import
          afterInput: ['@/components/episodeSettings#Mp3MetadataFetcher']
        },
      },
    },
    {
      name: 'duration', // required
      label: 'Duration',
      type: 'text', // required
      required: true,
      admin: {
        description: 'Episode length in time (HH:MM:SS)',
        condition: (data, siblingData) => siblingData.externalURL,
      },
    },
    {
      name: 'file_size', // required
      label: 'File size',
      type: 'text', // required
      required: true,
      admin: {
        description: 'Episode length in bytes',
        condition: (data, siblingData) => siblingData.externalURL,
      },
    },
    {
      type: 'upload',
      name: 'episode_audio',
      label: 'Upload episode',
      relationTo: 'media',
      admin: {
        condition: (data, siblingData) => siblingData.episode_host_type === 'self-host',
        className: 'episode-audio',
      }
    },
    {
      name: 'episode_explicit', // required
      type: 'radio', // required
      label: 'Explicit',
      options: [
        // required
        {
          label: 'Yes',
          value: 'yes',
        },
        {
          label: 'No',
          value: 'no',
        },
      ],
      admin: {
        description: 'Does this episode contain explicit language?',
        condition: (data, siblingData) => siblingData.externalURL ||  siblingData.episode_audio,
        layout: 'vertical',
      },
    },
    {
      type: 'upload',
      name: 'episode_cover_image',
      label: 'Episode cover image',
      relationTo: 'media',
      admin: {
        condition: (data, siblingData) => siblingData.externalURL ||  siblingData.episode_audio,
        className: 'episode-cover-image',
      }
    },
    {
      name: 'episode_synopsis', // required
      label: 'Synopsis',
      type: 'textarea', // required
      required: true,
      admin: {
        rows: 5,
        condition: (data, siblingData) => siblingData.episode_type === 'announcemnet' || (siblingData.externalURL ||  siblingData.episode_audio),
        description: 'A short summary'
      }
    },
    {
      name: 'episodeComponent', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => siblingData.externalURL ||  siblingData.episode_audio,
        components: {
          Field: '@/components/episodeSettings#ResetVideo',
        },
      },
    },
  ],
}