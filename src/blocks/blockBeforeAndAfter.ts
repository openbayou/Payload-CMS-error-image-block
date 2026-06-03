import type { Block } from 'payload'

export const blockBeforeAndAfter: Block = {
  slug: 'block-beforeandafter',
  interfaceName: 'blockBeforeAndAfter',
  labels: {
    singular: 'Before and After',
    plural: 'Before and After'
  },
  fields: [
    {
      type: 'upload',
      name: 'ImageBefore',
      label: 'Before image',
      relationTo: 'media',
    },
    {
      type: 'upload',
      name: 'ImageAfter',
      label: 'After image',
      relationTo: 'media',
    },
    {
      name: 'BeforeAndAfter_reset', // required
      type: 'ui', // required
      admin: {
        components: {
          Field: '@/components/blockBeforeAndAfter',
        },
        condition: (data, siblingData) => {
          // Show the component when either ImageBefore or ImageAfter has a value
          return Boolean(siblingData?.ImageBefore || siblingData?.ImageAfter);
        },
      },
    },
  ]
}