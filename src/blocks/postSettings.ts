import type { Block } from 'payload'

export const postSettings: Block = {
  slug: 'postSettings',
  interfaceName: 'postSettings',
  labels: {
    singular: 'Cover image',
    plural: 'Cover image'
  },
  fields: [
    {
      type: 'upload',
      name: 'cover_image',
      label: false,
      relationTo: 'media',
      admin: {
        className: 'post-cover-image',
      }
    },
    {
      name: 'post_type', // required
      label: 'Post type',
      type: 'radio', // required
      options: [
        // required
        {
          label: 'Normal',
          value: 'normal',
        },
        {
          label: 'Major',
          value: 'major',
        },
      ],
      defaultValue: 'normal', // The first value in options.
      admin: {
        className: 'post-type',
        layout: 'horizontal',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
    },
    {
      name: 'old_format', // required
      type: 'checkbox', // required
      label: 'Old format',
      admin: {
        className: 'post-old-format',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      defaultValue: false,
    },
    {
      name: 'old_format-575', // required
      type: 'checkbox', // required
      label: 'Set thumbnail to 575px',
      defaultValue: false,
      admin: {
        className: 'post-old-format-575px',
        condition: (data, siblingData) => siblingData.old_format === true,
      },
    },
    {
      name: 'remove-social', // required
      type: 'checkbox', // required
      label: 'Use vertical social media bar',
      admin: {
        className: 'post-remove-social',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      defaultValue: false,
    },
    {
      name: 'vertical-thumbnail', // required
      type: 'checkbox', // required
      label: 'Vertical thumbnail image',
      admin: {
        className: 'post-vertical-thumbnail',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      defaultValue: false,
    },    
    {
      name: 'post_description',
      label: 'Post description',
      type: 'textarea',
      admin: {
        rows: 3,
        className: 'post-description',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      }
    },
    {
      name: 'post_reveille', // required
      type: 'checkbox', // required
      label: 'Daily Reveille',
      admin: {
        className: 'post-reveille',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      defaultValue: false,
    },
    {
      name: 'post_location', // required
      type: 'checkbox', // required
      label: 'Location',
      admin: {
        className: 'post-location',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      defaultValue: false,
    },
    {
      name: 'post_location_text',
      label: 'Location',
      type: 'text',
      admin: {
        condition: (data, siblingData) => siblingData.post_location === true,
      },
    },
    {
      name: 'post_location_set_time', // required
      type: 'checkbox', // required
      label: 'Add local time',
      admin: {
        className: 'post-location',
        condition: (data, siblingData) => siblingData.post_location === true,
      },
      defaultValue: false,
    },
    {
      name: 'post_location_localtime', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => siblingData.post_location_set_time === true,
        components: {
          Field: '@/components/postSettings#AutoDateTimeField',
        },
      },
    },
    {
      name: 'post_location_localtime_date',
      label: 'Local time',
      type: 'date',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
          displayFormat: 'MM/dd/yy h:mm aa',
        },
        condition: (data, siblingData) => siblingData.post_location_set_time === true,
      },
    },
    {
      name: 'post_summary', // required
      label: 'Post summary',
      labels: {
        singular: 'Line',
        plural: 'Line',
      },
      type: 'array', // required
      admin: {
        className: 'post-summary',
        condition: (data, siblingData) => !!siblingData['cover_image'],
      },
      maxRows: 4,
      fields: [
        // required
        { 
          name: 'title',
          label: false,
          admin: {
            placeholder: 'Add sentence',
          },
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'post_settings_reset', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => !!siblingData['cover_image'],
        components: {
          Field: '@/components/postSettings#ResetPostSettings',
        },
      },
    },
  ],
}