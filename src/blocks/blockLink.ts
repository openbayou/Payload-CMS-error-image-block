// blockLink.ts - Using string paths for components
import type { Block } from 'payload';

export const blockLink: Block = {
  slug: 'block-link',
  interfaceName: 'blockLink',
  labels: {
    singular: 'Link',
    plural: 'Links',
  },
  fields: [
    {
      name: 'linkURL',
      label: 'URL',
      type: 'text',
      required: true,
      admin: {
        components: {
          // Use a string path instead of an import
          afterInput: ['@/components/blockLink#IframelyWatcher']
        },
      },
    },
    {
      name: 'linkPaywall', // required
      type: 'checkbox', // required
      label: 'Paywall',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkTitle',
      label: 'Title',
      type: 'text',
      admin: {
        className: 'link-title',
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkAuthor',
      label: 'Author',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkDesc',
      label: 'Description',
      type: 'textarea',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkPubdate',
      label: 'Published date',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkSite',
      label: 'Site',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      type: 'upload',
      name: 'linkImg',
      label: false,
      relationTo: 'media',
      admin: {
        className: 'link-image',
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        }
      }
    },
    {
      name: 'linkOptions', // required
      type: 'ui', // required
      admin: {
        condition: (data, siblingData) => {
          return siblingData?.linkURL && siblingData.linkURL.trim() !== '';
        },
        components: {
          Field: '@/components/blockLink#BlockLinkControls',
        },
      },
    },
  ],
}