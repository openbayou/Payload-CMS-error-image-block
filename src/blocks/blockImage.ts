import type { Block, FieldHook } from 'payload'

export const blockImage: Block = {
  slug: 'block-image',
  interfaceName: 'blockImage',
  labels: {
    singular: 'Image',
    plural: 'Images'
  },
  fields: [
    {      
      name: 'numberImages',
      type: 'select',
      label: 'Number of images',
      hasMany: false,
      options: Array.from({ length: 25 }, (_, i) => ({
        label: `${i + 1}`,
        value: `img_${(i + 1).toString().padStart(2, '0')}`
      })),
    },
    {
      type: 'upload',
      name: 'Image01',
      label: 'Image 1',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 1;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image02',
      label: 'Image 2',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 2;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image03',
      label: 'Image 3',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 3;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image04',
      label: 'Image 4',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 4;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image05',
      label: 'Image 5',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 5;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image06',
      label: 'Image 6',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 6;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image07',
      label: 'Image 7',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 7;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image08',
      label: 'Image 8',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 8;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image09',
      label: 'Image 9',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 9;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image10',
      label: 'Image 10',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 10;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image11',
      label: 'Image 11',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 11;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image12',
      label: 'Image 12',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 12;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image13',
      label: 'Image 13',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 13;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image14',
      label: 'Image 14',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 14;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image15',
      label: 'Image 15',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 15;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image16',
      label: 'Image 16',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 16;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image17',
      label: 'Image 17',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 17;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image18',
      label: 'Image 18',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 18;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image19',
      label: 'Image 19',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 19;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image20',
      label: 'Image 20',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 20;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image21',
      label: 'Image 21',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 21;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image22',
      label: 'Image 22',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 22;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image23',
      label: 'Image 23',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 23;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image24',
      label: 'Image 24',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 24;
        },
      }
    },
    {
      type: 'upload',
      name: 'Image25',
      label: 'Image 25',
      relationTo: 'media',
      hasMany: false,
      admin: {
        className: 'img-block',
        condition: (_: any, data: { numberImages?: string }) => {
          if (!data?.numberImages) return false;
          return parseInt(data.numberImages.replace('img_', ''), 10) >= 25;
        },
      }
    },
    {
      name: 'img_full',
      type: 'checkbox',
      label: 'Use full width',
      admin: {
        className: 'img-block-full-width',
        condition: (_: any, data: { [x: string]: any; }) => {
          return Object.keys(data || {}).some(key => key.startsWith('Image') && data[key]);
        },
      },
      defaultValue: false,
    },
    {
      name: 'img_set_width',
      type: 'checkbox',
      label: 'Set width of image',
      admin: {
        className: 'img-set-width',
        condition: (_: any, data: { [x: string]: any; }) => {
          return Object.keys(data || {}).some(key => key.startsWith('Image') && data[key]);
        },
      },
      defaultValue: false,
    },
    {
      name: 'img_width', // required
      type: 'number', // required
      label: false,
      admin: {
        placeholder: "Set width",
        className: 'img-width-enter',
        condition: (data, siblingData) => siblingData.img_set_width === true,
      }
    },
    {
      name: 'img_reset', // required
      type: 'ui', // required
      admin: {
        condition: (_: any, data: { [x: string]: any; }) => {
          return Object.keys(data || {}).some(key => key.startsWith('Image') && data[key]);
        },
        components: {
          Field: '@/components/blockImage',
        },
      },
    },
  ],
}