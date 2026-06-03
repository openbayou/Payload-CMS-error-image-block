import type { CollectionConfig } from 'payload'
import path from 'path';
import fs from 'fs';

// Helper function to check if user has super-admin role
const isSuperAdmin = (user: any): boolean => {
  return user?.roles?.includes('super-admin') || false;
};

// Helper function to move media files to assets folder
async function moveMediaToAssetsFolder(payload: any, mediaId: string) {
  try {
    const media = await payload.findByID({
      collection: 'media',
      id: mediaId,
    });

    if (!media || !media.filename) return;

    const staticDir = path.resolve(process.cwd(), 'media');
    const assetsPath = path.resolve(staticDir, 'assets');

    // Check if file is already in assets folder
    if (media.filename.startsWith('assets/')) {
      return; // Already in correct location
    }

    // Create assets directory if it doesn't exist
    if (!fs.existsSync(assetsPath)) {
      fs.mkdirSync(assetsPath, { recursive: true });
    }

    // Move main file
    const currentPath = path.resolve(staticDir, media.filename);
    const filename = path.basename(media.filename);
    const newPath = path.resolve(assetsPath, filename);
    const newRelativePath = `assets/${filename}`;

    if (fs.existsSync(currentPath)) {
      fs.renameSync(currentPath, newPath);

      // Update media document
      const updateData: any = { filename: newRelativePath };

      // Move and update resized images
      if (media.sizes) {
        const updatedSizes = { ...media.sizes };
        
        Object.keys(media.sizes).forEach((sizeKey) => {
          const size = media.sizes[sizeKey];
          if (size.filename) {
            const sizeCurrentPath = path.resolve(staticDir, size.filename);
            const sizeFilename = path.basename(size.filename);
            const sizeNewPath = path.resolve(assetsPath, sizeFilename);
            const sizeNewRelativePath = `assets/${sizeFilename}`;

            if (fs.existsSync(sizeCurrentPath)) {
              fs.renameSync(sizeCurrentPath, sizeNewPath);
              updatedSizes[sizeKey] = {
                ...size,
                filename: sizeNewRelativePath
              };
            }
          }
        });

        updateData.sizes = updatedSizes;
      }

      await payload.update({
        collection: 'media',
        id: mediaId,
        data: updateData,
      });
    }
  } catch (error) {
    console.error('Error moving media file to assets folder:', error);
  }
}

// Helper function to extract media IDs from sites data
function extractSitesMediaIds(data: any): string[] {
  const mediaIds: string[] = [];

  // Common fields that might contain media
  const mediaFields = [
    'site_icon',
    'themeLogo',
    'show_cover_art',
    'website_cover_art',
    'website_logo_transparent',
    'website_img_box',
    'website_img_mobile',
    'website_img_wide'
  ];

  // Check direct media fields
  mediaFields.forEach(field => {
    if (data[field] && typeof data[field] === 'string') {
      mediaIds.push(data[field]);
    }
  });

  // Check nested group fields
  if (data.group_coverart?.show_cover_art && typeof data.group_coverart.show_cover_art === 'string') {
    mediaIds.push(data.group_coverart.show_cover_art);
  }

  if (data.website_settings) {
    const websiteMediaFields = [
      'site_icon',
      'website_cover_art',
      'website_logo_transparent',
      'website_img_box',
      'website_img_mobile',
      'website_img_wide'
    ];

    websiteMediaFields.forEach(field => {
      if (data.website_settings[field] && typeof data.website_settings[field] === 'string') {
        mediaIds.push(data.website_settings[field]);
      }
    });
  }

  return [...new Set(mediaIds)]; // Remove duplicates
}

export const Sites: CollectionConfig = {
  slug: 'sites',
  admin: {
    group: 'Admin',
    useAsTitle: 'name',
  },
  labels: {
    singular: 'Sites',
    plural: 'Sites',
  },
  access: {
    read: () => true,
    update: ({ req }) => {
      // Check if user exists
      if (!req.user) return false;
      
      // Check if user has super-admin role
      return isSuperAdmin(req.user);
    }
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        // Set context to identify this as a sites collection operation
        if (req.context) {
          req.context.collection = 'sites';
        } else {
          req.context = { collection: 'sites' };
        }
        
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req, operation, previousDoc }) => {
        try {
          // Handle media file organization for sites
          const mediaIds = extractSitesMediaIds(doc);
          
          // Move each media file to the assets folder
          for (const mediaId of mediaIds) {
            await moveMediaToAssetsFolder(req.payload, mediaId);
          }
        } catch (error) {
          console.error('Error in Sites afterChange hook:', error);
          // Don't throw the error to prevent saving from failing
        }
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'domain',
      type: 'text',
      admin: {
        description: 'Used for domain mapping. do not add https',
      },
      index: true,
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      admin: {
        description: 'Used for url paths',
      },
      index: true,
      required: true,
    },
    {
      name: 'website_type', // required
      label: "Type of site",
      type: 'radio', // required
      options: [
        // required
        {
          label: 'Website',
          value: 'website',
        },
        {
          label: 'Podcast',
          value: 'podcast',
        },
        {
          label: 'Main',
          value: 'main'
        }
      ],
      admin: {
        layout: 'vertical',
        className: 'website-type'
      },
      validate: async (value, { req, operation, id }) => {
        // Only validate when selecting 'main'
        if (value === 'main') {
          try {
            // Query for existing documents with website_type: 'main'
            const existingMain = await req.payload.find({
              collection: 'sites',
              where: {
                website_type: {
                  equals: 'main'
                }
              },
              limit: 1
            });

            // If we found an existing 'main' document
            if (existingMain.docs.length > 0) {
              // For updates, check if it's the same document
              if (operation === 'update' && id) {
                const existingDoc = existingMain.docs[0];
                // Allow update if it's the same document
                if (existingDoc.id === id) {
                  return true;
                }
              }
              
              // Prevent creation/update to 'main' if another document already has it
              return 'A main site already exists. Only one main site is allowed.';
            }
          } catch (error) {
            console.error('Error validating website_type:', error);
            return 'Error validating website type. Please try again.';
          }
        }
        return true;
      }
    },
    {
      name: 'group_head_tags',
      type: 'group', // required
      label: false,
      admin: {
        condition: (data, siblingData) => siblingData.website_type === 'website' || siblingData.website_type === 'main'
      },
      fields: [
        {
            name: 'site_name',
            label: 'Site Name',
            type: 'text',
            admin: {
              description: 'Set the <title> tag and in the header'
            }
        },
        {
            name: 'site_meta_desc',
            label: 'Site Description',
            type: 'textarea',
            admin: {
              rows: 4,
              description: 'Set the <description> tag'
            },
        },
      ],
    },
    {
        name: 'site_icon',
        label: 'Site Icon',
        type: 'upload',
        relationTo: 'media',
        admin: {
          description: 'Set the icon in the browser',
          condition: (data, siblingData) => siblingData.website_type === 'website' || siblingData.website_type === 'main'
        }
    },
    {
        name: 'themeLogo',
        label: 'Logo',
        type: 'upload',
        relationTo: 'media',
        admin: {
          description: 'Upload a logo to the header',
          condition: (data, siblingData) => siblingData.website_type === 'website' || siblingData.website_type === 'main'
        }
    },
    {
        name: 'copyright',
        label: 'Copyright start date',
        type: 'text',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'main'
        }
    },
    {
        name: 'copyright_auto_year',
        label: 'Auto update the current year',
        type: 'checkbox', // Checkbox type
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'main'
        }
    },
    {
        name: 'theme_mail_address',
        label: 'Mailing address',
        type: 'textarea',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'main',
          rows: 4,
        },
    },
    {
        name: 'group_headers',
        type: 'group', // required
        label: 'Headers',
        admin: {
          className: 'main-headers',
          description: 'Add social media accounts to the header. Max 5',
          condition: (data, siblingData) => siblingData.website_type === 'main'
        },
        fields: [
          {
              name: 'main_header_menu',
              type: 'relationship',
              label: false,
              relationTo: 'social_media',
              hasMany: true,
              maxRows: 5,
              filterOptions: ({ data, siblingData }) => {
                  // Get the current site name from the sites collection
                  const currentSiteName = (data as any).name || (siblingData as any).name;
                  
                  if (currentSiteName) {
                      return {
                          'social_media_site.name': {
                              equals: currentSiteName
                          }
                      };
                  }
                  
                  return true;
              },
              admin: {
                placeholder: 'None',
                className: 'sites-header', 
                allowCreate: false,
              }
          },
        ],
    },
    {
        name: 'group_coverart',
        type: 'group', // required
        label: false,
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        },
        fields: [
          {
            name: 'show_cover_art', // required
            label: 'Cover art',
            type: 'upload', // required
            relationTo: 'media', // required
            admin: {
              description: 'Must be 1400 x 1400 and JPG'
            }
          },
          {
            name: 'show_explicit', // required
            type: 'checkbox', // required
            label: 'Explicit label',
          },
        ],
      },
      {
        name: 'show',
        type: 'text',
        label: 'Name of Show',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast',
          description: 'Name appears on RSS feed'
        }
      },
      {
        name: 'show_status', // required
        label: 'Show status',
        type: 'radio', // required
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast',
          description: 'Note: If cancelled is selected, Apple podcasts and others will block the show.'
        },
        options: [
          // required
          {
            label: 'Active',
            value: 'active',
          },
          {
            label: 'Suspended',
            value: 'suspended',
          },
          {
            label: 'Cancelled',
            value: 'cancelled',
          },
        ],
      },
      {
        name: 'active_frequency', // required
        label: 'Frequency',
        type: 'radio', // required
        admin: {
          condition: (data, siblingData) => siblingData.show_status === 'active',
        },
        options: [
          // required
          {
            label: 'Daily',
            value: 'daily',
          },
          {
            label: 'Weekly',
            value: 'weekly',
          },
          {
            label: 'Monthly',
            value: 'monthly',
          },
          {
            label: 'Yearly',
            value: 'yearly',
          },
        ],
      },
      {
        name: 'active_daily_days', // required
        label: 'Days of the week',
        type: 'radio', // required
        admin: {
          condition: (data, siblingData) => siblingData.active_frequency === 'daily',
        },
        options: [
          // required
          {
            label: 'Weekdays',
            value: 'weekdays',
          },
          {
            label: 'Weekdays + Saturday',
            value: 'weekdays_saturday',
          },
          {
            label: 'Weekdays + Sunday',
            value: 'weekdays_sunday',
          },
          {
            label: 'Everyday',
            value: 'everyday',
          },
        ],
      },
      {
        name: 'active_weedkly_days', // required
        label: 'Which day?',
        type: 'radio', // required
        admin: {
          condition: (data, siblingData) => siblingData.active_frequency === 'weekly',
        },
        options: [
          // required
          {
            label: 'Sunday',
            value: 'sunday',
          },
          {
            label: 'Monday',
            value: 'monday',
          },
          {
            label: 'Tuesday',
            value: 'tuesday',
          },
          {
            label: 'Wednesday',
            value: 'wednesday',
          },
                  {
            label: 'Thursday',
            value: 'thursday',
          },
          {
            label: 'Friday',
            value: 'friday',
          },
          {
            label: 'Saturday',
            value: 'saturday',
          },
        ],
      },
      {
        name: 'active_monthly_date',
        type: 'date',
        label: 'Set your day',
        admin: {
          description: 'Set your time. Include time zone',
          condition: (data, siblingData) => siblingData.active_frequency === 'monthly',
          date: {
            pickerAppearance: 'dayOnly',
            displayFormat: 'dd',
          },
        },
      },
      {
        name: 'time',
        type: 'text',
        label: 'Set time',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'description',
        type: 'textarea',
        label: 'Description',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'author',
        type: 'text',
        label: 'Author name',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'company',
        type: 'text',
        label: 'Company name',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'e-mail',
        type: 'text',
        label: 'e-Mail',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'voicemail',
        type: 'text',
        label: 'Voicemail number',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'category',
        type: 'text',
        label: 'Category',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        }
      },
      {
        name: 'website_settings',
        type: 'group', // required
        label: 'Website settings',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        },
        fields: [
          {
            name: 'website_site_name',
            type: 'text',
            label: 'Site name',
            admin: {
              description: 'Name will appear in <title> tag'
            }
          },
          {
              name: 'website_meta_desc',
              label: 'Site Description',
              type: 'textarea',
              admin: {
                  description: 'Description of the site for SEO and appear in <meta> tag in header',
                  rows: 4,
              },
          },
          {
            name: 'episodeOptions', // required
            label: 'Slug options',
            type: 'select', // required
            hasMany: false,
            admin: {
              isClearable: false,
              isSortable: false, // use mouse to drag and drop different values, and sort them according to your choice
            },
            options: [
              {
                label: 'Use episode number',
                value: 'use_episode',
              },
              {
                label: 'Use post title',
                value: 'use_post_title',
              }
            ],
          },
          {
              name: 'site_icon',
              label: 'Site Icon',
              type: 'upload',
              relationTo: 'media',
              admin: {
                  description: 'The favico icon. Appears when saving the site to the desktop or bookmark. Will override theme settings',
              }
          },
          {
            name: 'website_cover_art', // required
            label: 'Website Cover image',
            type: 'upload', // required
            relationTo: 'media', // required
            admin: {
              description: 'This is the cover art image that will appear on the website and not in the RSS feed'
            }
          },
          {
            name: 'website_logo_transparent', // required
            label: 'Transparent logo',
            type: 'upload', // required
            relationTo: 'media', // required
          },
          {
            name: 'website_logo_location_index', // required
            type: 'checkbox', // required
            label: 'Display on home page',
            admin: {
              className: 'website-logo-location',
              condition: (data, siblingData) => siblingData.website_logo_transparent, // Changed condition
            },
          },
          {
            name: 'website_logo_location_posts', // required
            type: 'checkbox', // required
            label: 'Display on posts',
            admin: {
              condition: (data, siblingData) => siblingData.website_logo_transparent, // Changed condition
            },
          },
          {
            type: 'row',
            admin: {
              className: 'border-color'
            },
            fields: [
              {
                name: 'website_border-color',
                label: 'Border-top border on name',
                type: 'text',
                defaultValue: '#ffffff',
                admin: {
                  className: 'color-wheel',
                  width: '15%'
                }
              },
              {
                name: 'colorwheel_border',
                type: 'ui',
                admin: {
                  components: {
                    Field: '@/components/colorwheel#ColorPickerFieldBorder', // Import the specific export
                  },
                },
              },
            ]
          },
          {
            name: 'website_background_type', // required
            label: 'Background type',
            type: 'radio', // required
            admin: {
              className: 'website-title-tag',
              layout: 'vertical',
            },
            options: [
              // required
              {
                label: 'Image',
                value: 'bg_image',
              },
              {
                label: 'No Image',
                value: 'bg_no_image',
              }
            ]
          },
          {
            name: 'website_img_box', // required
            label: 'Box image',
            type: 'upload', // required
            relationTo: 'media', // required
            admin: {
              description: 'Image must be 500 x 500px',
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_image',
            }
          },
          {
            name: 'website_img_mobile', // required
            label: 'Mobile image',
            type: 'upload', // required
            relationTo: 'media', // required
            admin: {
              description: 'Image must be 767 x 200px',
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_image',
            }
          },
          {
            name: 'website_img_wide', // required
            label: 'Wide image',
            type: 'upload', // required
            relationTo: 'media', // required
            admin: {
              description: 'Image must be 2100 x 136px',
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_image',
            }
          },
          {
            type: 'row',
            admin: {
              className: 'no-img-color',
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_no_image',
            },
            fields: [
              {
                name: 'website_color_top',
                label: 'Color 1 (top)',
                type: 'text',
                defaultValue: '#48a9e4',
                admin: {
                  className: 'color-wheel',
                  width: '10%'
                }
              },
              {
                name: 'colorwheel_top',
                type: 'ui',
                admin: {
                  components: {
                    Field: '@/components/colorwheel#ColorPickerFieldTop',
                  },
                },
              },
            ]
          },
          {
            type: 'row',
            admin: {
              className: 'no-img-color',
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_no_image',
            },
            fields: [
              {
                name: 'website_color_bottom',
                label: 'Color 2 (bottom)',
                type: 'text',
                defaultValue: '#0779bf',
                admin: {
                  className: 'color-wheel',
                  width: '10%'
                }
              },
              {
                name: 'colorwheel_bottom',
                type: 'ui',
                admin: {
                  components: {
                    Field: '@/components/colorwheel#ColorPickerFieldBottom',
                  },
                },
              },
            ]
          },
          {
            name: 'website_color_pattern', // required
            type: 'select', // required
            label: 'Pattern',
            hasMany: false,
            admin: {
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_no_image',
            },
            options: [
              {
                label: 'None',
                value: 'none'
              },
              {
                label: 'Snow',
                value: 'snow'
              },
              {
                label: 'Eye strain',
                value: 'eye_strain'
              },
              {
                label: 'Wallpaper',
                value: 'wallpaper'
              },
              {
                label: 'Moon',
                value: 'moon'
              },
              {
                label: 'Pattern',
                value: 'pattern'
              },
              {
                label: 'Sports',
                value: 'sports'
              },
              {
                label: 'Fabric',
                value: 'fabric'
              },
              {
                label: 'Squares',
                value: 'squares'
              },
              {
                label: 'Dots',
                value: 'dots'
              },
              {
                label: 'Granite',
                value: 'granite'
              },
            ],
          },
          {
            name: 'website_color_preview', // required
            type: 'ui', // required
            label: 'Preview',
            admin: {
              condition: (data, siblingData) => siblingData.website_background_type === 'bg_no_image',
              components: {
                Field: '@/components/colorwheel#ColorPickerFieldPreview',
              },
            },
          },
        ],
      },
      {
        name: 'apple',
        type: 'group', // required
        label: 'Apple podcast settings',
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        },
        fields: [
          {
            name: 'episodic', // required
            label: 'Episodic type',
            type: 'radio', // required
            admin: {
              description: 'Episodic is recurring, seasonal is split',
              style: { marginBottom: '0', paddingTop: '20px', paddingBottom: '10px', paddingLeft: '20px', paddingRight: '20px', borderTop: '1px solid var(--theme-elevation-100)', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' } // Custom styling for the group
            },
            options: [
              // required
              {
                label: 'Episodic',
                value: 'episodic',
              },
              {
                label: 'Seasonal',
                value: 'serial',
              },
            ],
            defaultValue: 'episodic', // The first value in options.
          },
          {
            name: 'subtitle',
            type: 'text',
            label: "Subtitle",
            admin: {
              style: { marginBottom: '0', paddingTop: '20px', paddingBottom: '10px', paddingLeft: '20px', paddingRight: '20px', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
            }
          },
          {
            name: 'description',
            label: 'Description',
            type: 'text',
            admin: {
              description: 'Description of the show, should be short',
              style: { marginBottom: '0', paddingTop: '20px', paddingBottom: '10px', paddingLeft: '20px', paddingRight: '20px', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
            }
          },
          {
            name: 'keywords',
            type: 'text',
            label: 'Keywords',
            admin: {
              description: 'Keywords to search for your show on Apple podcasts',
              style: { marginBottom: '0', paddingTop: '20px', paddingBottom: '10px', paddingLeft: '20px', paddingRight: '20px', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
            }
          },
          {
            name: 'apple_podcasts_category',
            type: 'array',
            label: false,
            minRows: 2,
            maxRows: 3,
            labels: {
              singular: 'Category',
              plural: 'Categories',
            },
            admin: {
              className: 'apple-podcast'
            },
            defaultValue: [{}],
            fields: [
              {
                name: 'apple_main_category',
                type: 'select',
                label: 'Main Category',
                required: true,
                admin: {
                  isClearable: false,
                },
                options: [
                  { label: 'Arts', value: 'arts' },
                  { label: 'Business', value: 'business' },
                  { label: 'Comedy', value: 'comedy' },
                  { label: 'Education', value: 'education' },
                  { label: 'Fiction', value: 'fiction' },
                  { label: 'Government', value: 'government' },
                  { label: 'History', value: 'history' },
                  { label: 'Health & Fitness', value: 'health_fitness' },
                  { label: 'Kids & Family', value: 'kids_family' },
                  { label: 'Leisure', value: 'leisure' },
                  { label: 'Music', value: 'music' },
                  { label: 'News', value: 'news' },
                  { label: 'Religion & Spirituality', value: 'religion_spirituality' },
                  { label: 'Science', value: 'science' },
                  { label: 'Society & Culture', value: 'society_culture' },
                  { label: 'Sports', value: 'sports' },
                  { label: 'Technology', value: 'technology' },
                  { label: 'True Crime', value: 'true_crime' },
                  { label: 'TV & Film', value: 'tv_film' },
                ],
              },
              // Arts subcategories
              {
                name: 'apple_subcategory_arts',
                type: 'select',
                label: 'Arts Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'arts',
                },
                options: [
                  { label: 'Books', value: 'books' },
                  { label: 'Design', value: 'design' },
                  { label: 'Fashion & Beauty', value: 'fashion_beauty' },
                  { label: 'Food', value: 'food' },
                  { label: 'Performing Arts', value: 'performing_arts' },
                  { label: 'Visual Arts', value: 'visual_arts' },
                ],
              },
              // Business subcategories
              {
                name: 'apple_subcategory_business',
                type: 'select',
                label: 'Business Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'business',
                },
                options: [
                  { label: 'Careers', value: 'careers' },
                  { label: 'Entrepreneurship', value: 'entrepreneurship' },
                  { label: 'Investing', value: 'investing' },
                  { label: 'Management', value: 'management' },
                  { label: 'Marketing', value: 'marketing' },
                  { label: 'Non-Profit', value: 'non_profit' },
                ],
              },
              // Comedy subcategories
              {
                name: 'apple_subcategory_comedy',
                type: 'select',
                label: 'Comedy Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'comedy',
                },
                options: [
                  { label: 'Comedy Interviews', value: 'comedy_interviews' },
                  { label: 'Improv', value: 'improv' },
                  { label: 'Stand-Up', value: 'stand_up' },
                ],
              },
              // Education subcategories
              {
                name: 'apple_subcategory_education',
                type: 'select',
                label: 'Education Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'education',
                },
                options: [
                  { label: 'Courses', value: 'courses' },
                  { label: 'How To', value: 'how_to' },
                  { label: 'Language Learning', value: 'language_learning' },
                  { label: 'Self-Improvement', value: 'self_improvement' },
                ],
              },
              // Fiction subcategories
              {
                name: 'apple_subcategory_fiction',
                type: 'select',
                label: 'Fiction Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'fiction',
                },
                options: [
                  { label: 'Comedy Fiction', value: 'comedy_fiction' },
                  { label: 'Drama', value: 'drama' },
                  { label: 'Science Fiction', value: 'science_fiction' },
                ],
              },
              // Health & Fitness subcategories
              {
                name: 'apple_subcategory_health_fitness',
                type: 'select',
                label: 'Health & Fitness Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'health_fitness',
                },
                options: [
                  { label: 'Alternative Health', value: 'alternative_health' },
                  { label: 'Fitness', value: 'fitness' },
                  { label: 'Medicine', value: 'medicine' },
                  { label: 'Mental Health', value: 'mental_health' },
                  { label: 'Nutrition', value: 'nutrition' },
                  { label: 'Sexuality', value: 'sexuality' },
                ],
              },
              // Kids & Family subcategories
              {
                name: 'apple_subcategory_kids_family',
                type: 'select',
                label: 'Kids & Family Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'kids_family',
                },
                options: [
                  { label: 'Education for Kids', value: 'education_for_kids' },
                  { label: 'Parenting', value: 'parenting' },
                  { label: 'Pets & Animals', value: 'pets_animals' },
                  { label: 'Stories for Kids', value: 'stories_for_kids' },
                ],
              },
              // Leisure subcategories
              {
                name: 'apple_subcategory_leisure',
                type: 'select',
                label: 'Leisure Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'leisure',
                },
                options: [
                  { label: 'Animation & Manga', value: 'animation_manga' },
                  { label: 'Automotive', value: 'automotive' },
                  { label: 'Aviation', value: 'aviation' },
                  { label: 'Crafts', value: 'crafts' },
                  { label: 'Games', value: 'games' },
                  { label: 'Hobbies', value: 'hobbies' },
                  { label: 'Home & Garden', value: 'home_garden' },
                  { label: 'Video Games', value: 'video_games' },
                ],
              },
              // Music subcategories
              {
                name: 'apple_subcategory_music',
                type: 'select',
                label: 'Music Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'music',
                },
                options: [
                  { label: 'Music Commentary', value: 'music_commentary' },
                  { label: 'Music History', value: 'music_history' },
                  { label: 'Music Interviews', value: 'music_interviews' },
                ],
              },
              // News subcategories
              {
                name: 'apple_subcategory_news',
                type: 'select',
                label: 'News Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'news',
                },
                options: [
                  { label: 'Business News', value: 'business_news' },
                  { label: 'Daily News', value: 'daily_news' },
                  { label: 'Entertainment News', value: 'entertainment_news' },
                  { label: 'News Commentary', value: 'news_commentary' },
                  { label: 'Politics', value: 'politics' },
                  { label: 'Sports News', value: 'sports_news' },
                  { label: 'Tech News', value: 'tech_news' },
                ],
              },
              // Religion & Spirituality subcategories
              {
                name: 'apple_subcategory_religion_spirituality',
                type: 'select',
                label: 'Religion & Spirituality Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'religion_spirituality',
                },
                options: [
                  { label: 'Buddhism', value: 'buddhism' },
                  { label: 'Christianity', value: 'christianity' },
                  { label: 'Hinduism', value: 'hinduism' },
                  { label: 'Islam', value: 'islam' },
                  { label: 'Judaism', value: 'judaism' },
                  { label: 'Religion', value: 'religion' },
                  { label: 'Spirituality', value: 'spirituality' },
                ],
              },
              // Science subcategories
              {
                name: 'apple_subcategory_science',
                type: 'select',
                label: 'Science Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'science',
                },
                options: [
                  { label: 'Astronomy', value: 'astronomy' },
                  { label: 'Chemistry', value: 'chemistry' },
                  { label: 'Earth Sciences', value: 'earth_sciences' },
                  { label: 'Life Sciences', value: 'life_sciences' },
                  { label: 'Mathematics', value: 'mathematics' },
                  { label: 'Natural Sciences', value: 'natural_sciences' },
                  { label: 'Nature', value: 'nature' },
                  { label: 'Physics', value: 'physics' },
                  { label: 'Social Sciences', value: 'social_sciences' },
                ],
              },
              // Society & Culture subcategories
              {
                name: 'apple_subcategory_society_culture',
                type: 'select',
                label: 'Society & Culture Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'society_culture',
                },
                options: [
                  { label: 'Documentary', value: 'documentary' },
                  { label: 'Personal Journals', value: 'personal_journals' },
                  { label: 'Philosophy', value: 'philosophy' },
                  { label: 'Places & Travel', value: 'places_travel' },
                  { label: 'Relationships', value: 'relationships' },
                ],
              },
              // Sports subcategories
              {
                name: 'apple_subcategory_sports',
                type: 'select',
                label: 'Sports Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'sports',
                },
                options: [
                  { label: 'Baseball', value: 'baseball' },
                  { label: 'Basketball', value: 'basketball' },
                  { label: 'Cricket', value: 'cricket' },
                  { label: 'Fantasy Sports', value: 'fantasy_sports' },
                  { label: 'Football', value: 'football' },
                  { label: 'Golf', value: 'golf' },
                  { label: 'Hockey', value: 'hockey' },
                  { label: 'Rugby', value: 'rugby' },
                  { label: 'Running', value: 'running' },
                  { label: 'Soccer', value: 'soccer' },
                  { label: 'Swimming', value: 'swimming' },
                  { label: 'Tennis', value: 'tennis' },
                  { label: 'Volleyball', value: 'volleyball' },
                  { label: 'Wilderness', value: 'wilderness' },
                  { label: 'Wrestling', value: 'wrestling' },
                ],
              },
              // TV & Film subcategories
              {
                name: 'apple_subcategory_tv_film',
                type: 'select',
                label: 'TV & Film Subcategory',
                admin: {
                  isClearable: true,
                  condition: (data, siblingData) => siblingData.apple_main_category === 'tv_film',
                },
                options: [
                  { label: 'After Shows', value: 'after_shows' },
                  { label: 'Film History', value: 'film_history' },
                  { label: 'Film Interviews', value: 'film_interviews' },
                  { label: 'Film Reviews', value: 'film_reviews' },
                  { label: 'TV Reviews', value: 'tv_reviews' },
                ],
              },
            ],
          }
        ],
      },
      {
        name: 'podcast_network',
        label: 'Podcast feeds',
        type: 'group', // required
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        },
        fields: [
          {
            name: 'external_podcast_feed', // required
            type: 'array', // required
            label: false,
            labels: {
              singular: 'External feed',
              plural: 'External feed',
            },
            admin: {
              className: 'podcast-provider'
            },
            fields: [
              // required
              {
                name: 'feed_providers', // required
                type: 'select', // required
                label: 'Provider',
                hasMany: false,
                admin: {
                  isClearable: true,
                  isSortable: true, // use mouse to drag and drop different values, and sort them according to your choice
                },
                options: [
                  {
                    label: 'RSS Feed',
                    value: 'rss',
                  },
                  {
                    label: 'Apple',
                    value: 'apple',
                  },
                  {
                    label: 'Google Play',
                    value: 'google',
                  },
                  {
                    label: 'Spotify',
                    value: 'spotify',
                  },
                  {
                    label: 'Pocketcasts',
                    value: 'pocketcasts',
                  },
                  {
                    label: 'Overcast',
                    value: 'overcast',
                  },
                  {
                    label: 'TunedIn',
                    value: 'tunedin',
                  },
                  {
                    label: 'SoundCloud',
                    value: 'soundcloud',
                  },
                  {
                    label: 'YouTube',
                    value: 'youtube',
                  },
                  {
                    label: 'iHeartPodcasts',
                    value: 'iheart',
                  },
                  {
                    label: 'Pandora',
                    value: 'pandora',
                  },
                ],
              },
              {
                name: 'rss_feed',
                label: 'RSS Feed',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'rss',
                },
              },
              {
                name: 'apple_feed',
                label: 'Apple podcasts',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'apple',
                },
              },
              {
                name: 'google_feed',
                label: 'Google Play',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'google',
                },
              },
              {
                name: 'spotify_feed',
                label: 'Spotify',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'spotify',
                },
              },
              {
                name: 'pocketcasts_feed',
                label: 'Pocketcasts',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'pocketcasts',
                },
              },
              {
                name: 'overcast_feed',
                label: 'Overcast',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'overcast',
                },
              },
              {
                name: 'tunedin_feed',
                label: 'TunedIn',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'tunedin',
                },
              },
              {
                name: 'soundcloud_feed',
                label: 'SoundCloud',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'soundcloud',
                },
              },
              {
                name: 'youtube_feed',
                label: 'YouTube',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'youtube',
                },
              },
              {
                name: 'iheartpodcast_feed',
                label: 'iHeart Podcasts',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'iheart',
                },
              },
              {
                name: 'pandora_feed',
                label: 'Pandora',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.feed_providers === 'pandora',
                },
              },
            ],
          },
        ],
      },
      {
        name: 'podcast_social_media',
        label: 'Social media',
        type: 'group', // required
        admin: {
          condition: (data, siblingData) => siblingData.website_type === 'podcast'
        },
        fields: [
          {
            name: 'podcast_social_media', // required
            type: 'array', // required
            label: false,
            labels: {
              singular: 'social media account',
              plural: 'social media account',
            },
            admin: {
              className: 'podcast-provider'
            },
            fields: [
              // required
              {
                name: 'podcast_social_media', // required
                type: 'select', // required
                label: 'Social Network',
                hasMany: false,
                admin: {
                  isClearable: true,
                  isSortable: true, // use mouse to drag and drop different values, and sort them according to your choice
                },
                options: [
                  {
                    label: 'Twitter',
                    value: 'twitter',
                  },
                  {
                    label: 'Facebook',
                    value: 'facebook',
                  },
                  {
                    label: 'TikTok',
                    value: 'tiktok',
                  },
                  {
                    label: 'Instagram',
                    value: 'instagram',
                  },
                  {
                    label: 'Bluesky',
                    value: 'bluesky',
                  },
                  {
                    label: 'Threads',
                    value: 'threads',
                  },
                  {
                    label: 'Twitch',
                    value: 'twitch',
                  },
                  {
                    label: 'Patreon',
                    value: 'patreon',
                  },
                  {
                    label: 'YouTube',
                    value: 'youtube',
                  }
                ],
              },
              {
                name: 'twitter_feed',
                label: 'Twitter username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'twitter',
                },
              },
              {
                name: 'facebook_feed',
                label: 'Facebook username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'facebook',
                },
              },
              {
                name: 'tiktok_feed',
                label: 'TikTok userame',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'tiktok',
                },
              },
              {
                name: 'instagram_feed',
                label: 'Instagram username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'instagram',
                },
              },
              {
                name: 'bluesky_feed',
                label: 'Bluesky username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'bluesky',
                },
              },
              {
                name: 'threads_feed',
                label: 'Threads username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'threads',
                },
              },
              {
                name: 'twitch_feed',
                label: 'Twitch username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'twitch',
                },
              },
              {
                name: 'patreon_feed',
                label: 'Patreon username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'patreon',
                },
              },
              {
                name: 'youtube_feed',
                label: 'YouTube username',
                type: 'text',
                admin: {
                  condition: (data, siblingData) => siblingData.podcast_social_media === 'youtube',
                },
              }
            ]
          }
        ]
      }
  ],
}

export default Sites