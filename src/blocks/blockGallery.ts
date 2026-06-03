import type { Block, FieldHook } from 'payload'

export const blockGallery: Block = {
  slug: 'block-gallery',
  interfaceName: 'blockGallery',
  
  labels: {
    singular: 'Photo gallery',
    plural: 'Photo gallery'
  },
  fields: [
    {
      name: 'gallery_note',
      type: 'text',
      label: 'Please note:',
      admin: {
        placeholder: 'The first image will be set as the thumbnail fo the post',
        readOnly: true,
        className: 'gallery-note',
        condition: function(data, siblingData) {
          return siblingData?.gallery && Array.isArray(siblingData.gallery) && siblingData.gallery.length >= 1;
        },
      }
    },
    {
      type: 'upload',
      name: 'gallery',
      label: false,
      relationTo: 'media',
      hasMany: true,
      admin: {
        className: 'photo-gallery'
      }
    },
    {
      name: 'gallery_reset',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/blockGallery#DeleteGalleryButton',
        },
        condition: function(data, siblingData) {
          return siblingData?.gallery && Array.isArray(siblingData.gallery) && siblingData.gallery.length >= 1;
        },
      },
    },
  ],
}