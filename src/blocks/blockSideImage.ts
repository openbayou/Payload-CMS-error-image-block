import type { Block } from 'payload'

// Define the interface for the block data
interface BlockSideImageData {
  ImageSide?: string
  sideimg_position?: string
  side_img_larger?: boolean
  side_img_full?: boolean
}

export const blockSideImage: Block = {
  slug: 'block-sideimage',
  interfaceName: 'blockSideImage',
  labels: {
    singular: 'Side Image',
    plural: 'Side Image'
  },
  fields: [
    {
      type: 'upload',
      name: 'ImageSide',
      label: false,
      relationTo: 'media',
    },
    {
      name: 'sideimg_position',
      type: 'radio',
      label: 'Position',
      options: [
        {
          label: 'Left',
          value: 'sideimg_pos_left',
        },
        {
          label: 'Right',
          value: 'sideimg_pos_right',
        },
      ],
      defaultValue: 'sideimg_pos_left',
      admin: {
        className: 'side-img-position',
        layout: 'horizontal',
        condition: (data, siblingData) => !!siblingData['ImageSide'],
      },
    },
    {
      name: 'side_img_larger',
      type: 'checkbox',
      label: 'Use larger image',
      validate: (value, { siblingData }) => {
        const typedSiblingData = siblingData as BlockSideImageData
        if (value && typedSiblingData?.side_img_full) {
          return 'Cannot select both "Use larger image" and "Use full image"'
        }
        return true
      },
      admin: {
        className: 'side-img-larger',
        condition: (data, siblingData) => {
          const typedSiblingData = siblingData as BlockSideImageData
          return !!siblingData['ImageSide'] && !typedSiblingData?.side_img_full
        },
      }
    },
    {
      name: 'side_img_full',
      type: 'checkbox',
      label: 'Use full image',
      validate: (value, { siblingData }) => {
        const typedSiblingData = siblingData as BlockSideImageData
        if (value && typedSiblingData?.side_img_larger) {
          return 'Cannot select both "Use full image" and "Use larger image"'
        }
        return true
      },
      admin: {
        condition: (data, siblingData) => {
          const typedSiblingData = siblingData as BlockSideImageData
          return !!siblingData['ImageSide'] && !typedSiblingData?.side_img_larger
        },
      }
    },
    {
      name: 'SideIMGOptions',
      type: 'ui',
      admin: {
        condition: (data, siblingData) => !!siblingData['ImageSide'],
        components: {
          Field: '@/components/blockSideImage',
        },
      },
    },
  ]
}