import type { Block } from 'payload'

export const blockAudio: Block = {
    slug: 'block-audio',
    interfaceName: 'blockAudio',
    labels: {
        singular: 'Audio',
        plural: 'Audio'
    },
    fields: [
    {
      name: 'audio_select', // required
      type: 'radio', // required
      label: 'Type of audio',
      options: [
        {
          label: 'External',
          value: 'audio_external',
        },
        {
          label: 'Self-hosted',
          value: 'audio_selfhost',
        }
      ],
      admin: {
        className: 'audio-select',
        layout: 'vertical',
      },
    },
    // enternal
    {
        name: 'audio_url', // required
        type: 'text', // required
        label: 'Audio URL',
        admin: {
          condition: (_, siblingData) => {
            return siblingData.audio_select === 'audio_external';
          },
          className: 'audio-first'
        }
    },
    // Self-host
    {
        type: 'upload',
        name: 'audio',
        label: false,
        relationTo: 'media',
        hasMany: false,
        admin: {
          condition: (_, siblingData) => {
            return siblingData.audio_select === 'audio_selfhost';
          },
          className: 'audio-first'
        }
    },
    {
        name: 'audio_reset', // required
        type: 'ui', // required
        admin: {
          condition: (data, siblingData) => {
            return (siblingData?.audio_url && siblingData.audio_url.trim() !== '') ||
            (siblingData['audio']);  // Just check if the upload field has a value
          },
          components: {
            Field: '@/components/blockAudio',
          },
        },
    },
  ]
}