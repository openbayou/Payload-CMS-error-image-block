import type { Block } from 'payload'

export const blockSocial: Block = {
    slug: 'block-social',
    interfaceName: 'blockSocial',
    labels: {
        singular: 'Social',
        plural: 'Social'
    },
    fields: [
        {
            name: 'social-network', // required
            label: 'Select network',
            type: 'select', // required
            hasMany: false,
            options: [
              {
                label: 'Bluesky',
                value: 'bluesky',
              },
              {
                label: 'Facebook',
                value: 'fb',
              },
              {
                label: 'Instagram',
                value: 'insta',
              },    
              {
                label: 'LinkedIn',
                value: 'linkedin',
              },  
              {
                label: 'Mastodon',
                value: 'mastodon',
              },  
              {
                label: 'Threads',
                value: 'threads',
              },
              {
                label: 'TikTok',
                value: 'tiktok',
              },
              {
                label: 'Twitter/X',
                value: 'twitter',
              },
            ],
        },
        {
          name: 'BlueskyURL',
          label: 'URL',
          type: 'text',
          admin: {
            condition: (data, siblingData) => {
                return siblingData['social-network'] === 'bluesky';
            },
            components: {
                // Use a string path instead of an import
                afterInput: ['@/components/blockSocial#BlueskyOEmbed']
            },
          }
      },
      {
          name: 'BlueskyUser',
          label: 'Username',
          type: 'text',
          admin: {
            className: 'first-item',
            condition: (data, siblingData) => {
                return siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '';
            }
          }
      },
      {
          name: 'BlueskyAuthor',
          label: 'Author',
          type: 'text',
          admin: {
            condition: (data, siblingData) => {
                return siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '';
            }
          }
      },
      {
          name: 'BlueskyMessage', // required
          type: 'textarea', // required
          label: 'Message',
          admin: {
            condition: (data, siblingData) => {
                return siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '';
            },
            rows: 6
          }
      },
      {
          name: 'BlueskyPubDate',
          label: 'Publish date',
          type: 'text',
          admin: {
            condition: (data, siblingData) => {
                return siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '';
            }
          }
      },
            {
          name: 'BlueskyBlockquote',
          label: 'Blockquote data',
          type: 'text',
          admin: {
            condition: (data, siblingData) => {
                return siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '';
            }
          }
      },
      {
        name: 'FacebookURL',
        label: 'URL',
        type: 'text',
        admin: {
          condition: (data, siblingData) => {
              return siblingData['social-network'] === 'fb';
          },
          components: {
              // Use a string path instead of an import
              afterInput: ['@/components/blockSocial#FacebookOEmbed']
          },
        }
    },
    {
        name: 'FacebookUser',
        label: 'Username',
        type: 'text',
        admin: {
          className: 'first-item',
          condition: (data, siblingData) => {
              return siblingData?.FacebookURL && siblingData.FacebookURL.trim() !== '';
          }
        }
    },
    {
        name: 'FacebookMessage', // required
        type: 'textarea', // required
        label: 'Tweet',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.FacebookURL && siblingData.FacebookURL.trim() !== '';
          },
          rows: 6
        }
    },
    {
      name: 'InstagramURL',
      label: 'URL',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData['social-network'] === 'insta';
        },
        components: {
            // Use a string path instead of an import
            afterInput: ['@/components/blockSocial#InstagramOEmbed']
        },
      }
  },
  {
      name: 'InstagramAuthor',
      label: 'User',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.InstagramURL && siblingData.InstagramURL.trim() !== '';
        }
      }
  },
  {
      name: 'InstagramMessage', // required
      type: 'textarea', // required
      label: 'Message',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.InstagramURL && siblingData.InstagramURL.trim() !== '';
        },
        rows: 6
      }
  },
  {
      name: 'InstagramPubDate',
      label: 'Publish date',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.InstagramURL && siblingData.InstagramURL.trim() !== '';
        }
      }
  },
    {
        name: 'LinkedinURL',
        label: 'URL',
        type: 'text',
        admin: {
          condition: (data, siblingData) => {
              return siblingData['social-network'] === 'linkedin';
          },
          components: {
              // Use a string path instead of an import
              afterInput: ['@/components/blockSocial#LinkedinOEmbed']
          },
        }
    },
    {
        name: 'LinkedinAuthor',
        label: 'Author',
        type: 'text',
        admin: {
            className: 'first-item',
            condition: (data, siblingData) => {
              return siblingData?.LinkedinURL && siblingData.LinkedinURL.trim() !== '';
          },
        }
    },
    {
        name: 'LinkedinMessage', // required
        type: 'textarea', // required
        label: 'Message',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.LinkedinURL && siblingData.LinkedinURL.trim() !== '';
          },
          rows: 6
        }
    },
    {
        name: 'MastodonURL',
        label: 'URL',
        type: 'text',
        admin: {
          condition: (data, siblingData) => {
              return siblingData['social-network'] === 'mastodon';
          },
          components: {
              // Use a string path instead of an import
              afterInput: ['@/components/blockSocial#MastodonOEmbed']
          },
        }
    },
    {
        name: 'MastodonAuthor',
        label: 'Author',
        type: 'text',
        admin: {
            className: 'first-item',
            condition: (data, siblingData) => {
              return siblingData?.MastodonURL && siblingData.MastodonURL.trim() !== '';
          },
        }
    },
    {
        name: 'MastodonMessage', // required
        type: 'textarea', // required
        label: 'Message',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.MastodonURL && siblingData.MastodonURL.trim() !== '';
          },
          rows: 6
        }
    },
    {
        name: 'MastodonEmbed',
        label: 'Embed code',
        type: 'text',
        admin: {
            condition: (data, siblingData) => {
              return siblingData?.MastodonURL && siblingData.MastodonURL.trim() !== '';
          },
        }
    },
    {
      name: 'ThreadsURL',
      label: 'URL',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData['social-network'] === 'threads';
        },
        components: {
            // Use a string path instead of an import
            afterInput: ['@/components/blockSocial#ThreadsOEmbed']
        },
      }
  },
  {
        name: 'ThreadsUser',
        label: 'Username',
        type: 'text',
        admin: {
          className: 'first-item',
          condition: (data, siblingData) => {
              return siblingData?.ThreadsURL && siblingData.ThreadsURL.trim() !== '';
          }
        }
    },
    {
        name: 'ThreadsAuthor',
        label: 'Author',
        type: 'text',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.ThreadsURL && siblingData.ThreadsURL.trim() !== '';
          }
        }
    },
    {
        name: 'ThreadsMessage', // required
        type: 'textarea', // required
        label: 'Tweet',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.ThreadsURL && siblingData.ThreadsURL.trim() !== '';
          },
          rows: 6
        }
    },
    {
      name: 'TiktokURL',
      label: 'URL',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData['social-network'] === 'tiktok';
        },
        components: {
            // Use a string path instead of an import
            afterInput: ['@/components/blockSocial#TikTokOEmbed']
        },
      }
  },
  {
        name: 'TiktokUser',
        label: 'Username',
        type: 'text',
        admin: {
          className: 'first-item',
          condition: (data, siblingData) => {
              return siblingData?.TiktokURL && siblingData.TiktokURL.trim() !== '';
          }
        }
    },
    {
        name: 'TiktokMessage', // required
        type: 'textarea', // required
        label: 'Tweet',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.TiktokURL && siblingData.TiktokURL.trim() !== '';
          },
          rows: 6
        }
    },
    {
        name: 'TiktokEmbed',
        label: 'Embed',
        type: 'text',
        admin: {
          condition: (data, siblingData) => {
              return siblingData?.TiktokURL && siblingData.TiktokURL.trim() !== '';
          }
        }
    },
    {
      name: 'TwitterURL',
      label: 'URL',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData['social-network'] === 'twitter';
        },
        components: {
            // Use a string path instead of an import
            afterInput: ['@/components/blockSocial#TwitterOEmbed']
        },
      }
  },
  {
      name: 'TwitterUser',
      label: 'Username',
      type: 'text',
      admin: {
        className: 'first-item',
        condition: (data, siblingData) => {
            return siblingData?.TwitterURL && siblingData.TwitterURL.trim() !== '';
        }
      }
  },
  {
      name: 'TwitterAuthor',
      label: 'Author',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.TwitterURL && siblingData.TwitterURL.trim() !== '';
        }
      }
  },
  {
      name: 'TwitterMessage', // required
      type: 'textarea', // required
      label: 'Tweet',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.TwitterURL && siblingData.TwitterURL.trim() !== '';
        },
        rows: 6
      }
  },
  {
      name: 'TwitterPubDate',
      label: 'Publish date',
      type: 'text',
      admin: {
        condition: (data, siblingData) => {
            return siblingData?.TwitterURL && siblingData.TwitterURL.trim() !== '';
        }
      }
  },
  {
    name: 'SocialReset', // required
    type: 'ui', // required
    admin: {
      condition: (data, siblingData) => {
        return (siblingData?.BlueskyURL && siblingData.BlueskyURL.trim() !== '') ||
        (siblingData?.FacebookURL && siblingData.FacebookURL.trim() !== '') ||
        (siblingData?.InstagramURL && siblingData.InstagramURL.trim() !== '') ||
        (siblingData?.LinkedinURL && siblingData.LinkedinURL.trim() !== '') ||
        (siblingData?.MastodonURL && siblingData.MastodonURL.trim() !== '') ||
        (siblingData?.ThreadsURL && siblingData.ThreadsURL.trim() !== '') ||
        (siblingData?.TiktokURL && siblingData.TiktokURL.trim() !== '') ||
        (siblingData?.TwitterURL && siblingData.TwitterURL.trim() !== '');
      },
      components: {
        Field: '@/components/blockSocial#ResetSocialBlock',
      },
    },
  },
  ]
}