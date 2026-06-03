import { CollectionConfig, Where } from 'payload';
import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import { episodeSettings } from '@/blocks/episodeSettings';
import { ObjectId } from 'mongodb';
import path from 'path';
import fs from 'fs';

// Define TypeScript interfaces for Lexical node structure
interface LexicalNode {
  type: string;
  fields?: {
    blockType?: string;
    linkURL?: string;
    linkOutput?: string;
    [key: string]: any;
  };
  children?: LexicalNode[];
  [key: string]: any;
}

// Helper function to create URL-friendly slug from title
const createSlugFromTitle = (title: string): string => {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, '') // Remove leading and trailing hyphens
    .trim();
};

// Helper function to format post ID with hyphens for URL-friendly format
const formatPostId = (postId: string): string => {
  // Convert ObjectId string to hyphenated format
  // Example: 507f1f77bcf86cd799439011 -> 507f-1f77-bcf8-6cd7-9943-9011
  return postId.replace(/(.{4})/g, '$1-').slice(0, -1);
};

// Helper function to generate slug
const generateSlug = async (data: any, req: any, operation: string, originalDoc?: any): Promise<string> => {
  try {
    // Get the show information
    if (!data.podcast_shows) {
      const titleSlug = createSlugFromTitle(data.title || 'untitled');
      // Generate or use existing post ID for non-episode posts
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `${titleSlug}-${formatPostId(postId)}`;
    }

    const show = await req.payload.findByID({
      collection: 'sites',
      id: data.podcast_shows,
    });

    if (!show) {
      const titleSlug = createSlugFromTitle(data.title || 'untitled');
      // Generate or use existing post ID for non-episode posts
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `episode/${titleSlug}-${formatPostId(postId)}`;
    }

    // Access episodeOptions from the nested website_settings group
    const episodeOptions = show.website_settings?.episodeOptions || null;

    // Get category information
    if (!data.podcast_show_category) {
      const titleSlug = createSlugFromTitle(data.title || 'untitled');
      // Generate or use existing post ID for non-episode posts
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `episode/${titleSlug}-${formatPostId(postId)}`;
    }

    const category = await req.payload.findByID({
      collection: 'category',
      id: data.podcast_show_category,
    });

    if (!category) {
      const titleSlug = createSlugFromTitle(data.title || 'untitled');
      // Generate or use existing post ID for non-episode posts
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `episode/${titleSlug}-${formatPostId(postId)}`;
    }

    // Access the category_name field properly
    const categoryName = category.category_name || 'Episode';
    const titleSlug = createSlugFromTitle(data.title || 'untitled');
    const categoryLower = categoryName.toLowerCase();
    
    // Handle slug generation based on episode options and category
    if (categoryLower === 'episode' && episodeOptions === 'use_episode') {
      // Count existing posts in this category for this show (excluding current post if updating)
      const whereCondition: Where = {
        and: [
          {
            podcast_shows: {
              equals: data.podcast_shows,
            },
          },
          {
            podcast_show_category: {
              equals: data.podcast_show_category,
            },
          },
        ],
      };

      // If updating, exclude the current document
      if (operation === 'update' && originalDoc?.id) {
        whereCondition.and!.push({
          id: {
            not_equals: originalDoc.id,
          },
        });
      }

      const existingPosts = await req.payload.find({
        collection: 'episode',
        where: whereCondition,
        limit: 1000, // Adjust based on your needs
      });

      const nextEpisodeNumber = existingPosts.totalDocs + 1;
      // For numbered episodes, don't add post ID - keep as just the number
      return `${nextEpisodeNumber}`;
    } else if ((categoryLower === 'announcements' || categoryLower === 'announcement') && episodeOptions === 'use_episode') {
      // For announcements, always use title-based slug with post ID
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `${titleSlug}-${formatPostId(postId)}`;
    } else if (categoryLower === 'announcements' || categoryLower === 'announcement') {
      // Add post ID to announcement slugs
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `${titleSlug}-${formatPostId(postId)}`;
    } else if (categoryLower === 'specials' || categoryLower === 'special') {
      // Add post ID to special slugs
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `${titleSlug}-${formatPostId(postId)}`;
    } else {
      // Default case: use title-based slug with post ID for episodes when use_post_title is selected
      // or for any other category
      const postId = originalDoc?.id || data.id || new ObjectId().toString();
      return `${titleSlug}-${formatPostId(postId)}`;
    }
  } catch (error) {
    console.error('Error generating slug:', error);
    const titleSlug = createSlugFromTitle(data.title || 'untitled');
    // Fallback: generate new ObjectId for post ID
    const postId = new ObjectId().toString();
    return `${titleSlug}-${formatPostId(postId)}`;
  }
};

// Helper function to move media files to correct date folder
async function moveMediaToDateFolder(payload: any, mediaId: string, targetDate: Date) {
  try {
    const media = await payload.findByID({
      collection: 'media',
      id: mediaId,
    });

    if (!media || !media.filename) return;

    const staticDir = path.resolve(process.cwd(), 'media');
    const year = targetDate.getFullYear().toString();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');

    // Check if file is already in correct location
    const currentPath = path.resolve(staticDir, media.filename);
    const expectedPath = path.resolve(staticDir, year, month);

    if (media.filename.startsWith(`${year}/${month}/`)) {
      return; // Already in correct location
    }

    // Create new directory structure
    if (!fs.existsSync(expectedPath)) {
      fs.mkdirSync(expectedPath, { recursive: true });
    }

    // Move main file
    const filename = path.basename(media.filename);
    const newPath = path.resolve(expectedPath, filename);
    const newRelativePath = `${year}/${month}/${filename}`;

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
            const sizeNewPath = path.resolve(expectedPath, sizeFilename);
            const sizeNewRelativePath = `${year}/${month}/${sizeFilename}`;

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
    console.error('Error moving media file:', error);
  }
}

// Helper function to extract media IDs from post data
function extractMediaIds(data: any): string[] {
  const mediaIds: string[] = [];

  // Check postSettings for cover_image
  if (data.postSettings && Array.isArray(data.postSettings)) {
    data.postSettings.forEach((setting: any) => {
      if (setting.cover_image && typeof setting.cover_image === 'string') {
        mediaIds.push(setting.cover_image);
      }
    });
  }

  // Check content blocks for media
  if (data.content && data.content.root && data.content.root.children) {
    function traverseContent(nodes: any[]): void {
      nodes.forEach(node => {
        if (node.type === 'block' && node.fields) {
          // Check for image fields in blocks
          Object.values(node.fields).forEach((field: any) => {
            if (typeof field === 'string' && field.match(/^[0-9a-fA-F]{24}$/)) {
              mediaIds.push(field);
            }
          });
        }
        if (node.children) {
          traverseContent(node.children);
        }
      });
    }
    traverseContent(data.content.root.children);
  }

  return [...new Set(mediaIds)]; // Remove duplicates
}

const Episode: CollectionConfig = {
  slug: 'episode',
  admin: {
    group: 'Main',
    defaultColumns: ['title', 'createdAt'],
    useAsTitle: 'title',
  },
  access: {
    read: () => true,
    create: () => true,
    update: () => true,
    delete: () => true,
  },
  hooks: {
    beforeRead: [
      async ({ req, query }) => {
        // Skip filtering for admin panel
        if (req.url?.includes('/admin')) {
          return;
        }
        
        // Only apply filtering if we have headers
        if (req.headers && typeof req.headers.get === 'function') {
          const hostname = req.headers.get('host')?.split(':')[0]; // Remove port
          
          if (hostname) {
            const sites = await req.payload.find({
              collection: 'sites',
              where: {
                domain: { equals: hostname }
              },
              limit: 1
            });
            
            if (sites.docs[0]) {
              query.where = {
                ...query.where,
                podcast_shows: { equals: sites.docs[0].id }
              };
            }
          }
        }
      }
    ],
    beforeChange: [
      async ({ data, req, operation, originalDoc }) => {
        // Only set createdAt on create operations
        if (operation === 'create') {
          // Use publishDate if it exists, otherwise use past-setDate
          const customDate = data.publishDate || data['past-setDate'];
          
          if (customDate) {
            data.createdAt = new Date(customDate);
          }
        }
        
        // Generate slug based on the requirements
        if (data.title && (data.podcast_shows || data.podcast_show_category)) {
          data.slug = await generateSlug(data, req, operation, originalDoc);
        }

        // Generate episode number if needed
        if (data.podcast_shows && data.podcast_show_category) {
          try {
            // Get the show information
            const show = await req.payload.findByID({
              collection: 'sites',
              id: data.podcast_shows,
            });

            // Get category information
            const category = await req.payload.findByID({
              collection: 'category',
              id: data.podcast_show_category,
            });

            if (show && category) {
              // Access episodeOptions from the nested website_settings group
              const episodeOptions = show.website_settings?.episodeOptions || null;
              
              const categoryName = category.category_name || 'Episode';

              // Only set episode number for "Episode" category (regardless of episodeOptions)
              if (categoryName.toLowerCase() === 'episode') {
                // Count existing posts in this category for this show (excluding current post if updating)
                const whereCondition: Where = {
                  and: [
                    {
                      podcast_shows: {
                        equals: data.podcast_shows,
                      },
                    },
                    {
                      podcast_show_category: {
                        equals: data.podcast_show_category,
                      },
                    },
                  ],
                };

                // If updating, exclude the current document
                if (operation === 'update' && originalDoc?.id) {
                  whereCondition.and!.push({
                    id: {
                      not_equals: originalDoc.id,
                    },
                  });
                }

                const existingPosts = await req.payload.find({
                  collection: 'episode',
                  where: whereCondition,
                  limit: 1000,
                });

                const nextEpisodeNumber = existingPosts.totalDocs + 1;
                data.episodeNum = nextEpisodeNumber.toString();
              } else {
                // Clear episode number for non-episode/non-announcement categories
                data.episodeNum = '';
              }
            } else {
              // Clear episode number if show or category not found
              data.episodeNum = '';
            }
          } catch (error) {
            console.error('Error generating episode number:', error);
            // Don't throw the error to prevent saving from failing
          }
        }
        
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req, operation, previousDoc }) => {
        try {
          // Handle media file organization based on post date
          const targetDate = doc.publishDate || doc['past-setDate'];
          if (targetDate) {
            const mediaIds = extractMediaIds(doc);
            
            // Move each media file to the correct date folder
            for (const mediaId of mediaIds) {
              await moveMediaToDateFolder(req.payload, mediaId, new Date(targetDate));
            }
          }

          // Handle scheduling logic
          if (doc.post_status === 'schedule' && doc.publishDate) {
            const publishDate = new Date(doc.publishDate);
            const now = new Date();

            // Only schedule if the publish date is in the future
            if (publishDate > now) {
              // Check if jobs are available
              if (req.payload.jobs && typeof req.payload.jobs.queue === 'function') {
                try {
                  const job = await req.payload.jobs.queue({
                    task: 'publishScheduledPost',
                    input: { postId: doc.id },
                    runAt: publishDate,
                  } as any);
                } catch (jobError) {
                  console.error('Failed to create job:', jobError);
                }
              } else {
                console.log('Jobs system not available, post scheduled but needs manual publishing');
              }
            }
          }
        } catch (error) {
          console.error('Error in afterChange hook:', error);
          // Don't throw the error to prevent saving from failing
        }
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'textarea',
      label: false,
      admin: {
        rows: 1,
        placeholder: 'Add title',
        className: 'post-title',
      },
      required: true,
    },
    {
      name: 'episodeSettings',
      admin: {
        className: 'episode-settings',
        initCollapsed: false,
        isSortable: false,
      },
      type: 'blocks',
      label: false,
      blocks: [episodeSettings],
      minRows: 1,
      maxRows: 1,
      defaultValue: [
        {
          blockType: 'episodeSettings',
        },
      ],
    },
    {
      name: 'content',
      type: 'richText',
      label: false,
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => {
          return [
            ...defaultFeatures,
            BlocksFeature({
              blocks: [
                
              ],
            }),
          ];
        },
      }),
      admin: {
        className: 'posts-content',
      },
    },
    {
      type: 'tabs', // required
      tabs: [
        // required
        {
          label: 'Post', // required
          fields: [
            // required
{
          name: 'sidebar_component', // required
          type: 'ui', // required
          admin: {
            components: {
              Field: '@/components/sidebar',
            },
          },
        },
        {
          name: 'post_status', // required
          type: 'select', // required
          label: 'Post status',
          hasMany: false,
          defaultValue: 'publish',
          admin: {
            className: 'post-status',
            isClearable: false,
            isSortable: false, // use mouse to drag and drop different values, and sort them according to your choice
          },
          options: [
            {
              label: 'Publish',
              value: 'publish',
            },
            {
              label: 'Draft',
              value: 'draft',
            },
            {
              label: 'Schedule',
              value: 'schedule',
            },
          ],
        },
        {
          name: 'dateHideInfo',
          label: false,
          type: 'text',
          admin: {
            readOnly: true,
            description: 'Schedule post disabled. Clear publish date.',
            className: 'publish-date-hide',
            condition: (data, siblingData) => {
              return siblingData.post_status === 'schedule' && data['past-setDate'];
            }, 
          },
        },
        {
          name: 'publishDate',
          label: 'Set date',
          type: 'date',
          admin: {
            date: {
              pickerAppearance: 'dayAndTime',
              displayFormat: 'MM/dd/yy h:mm aa',
            },
            className: 'post-schedule',    
            condition: (data, siblingData) => {
              return siblingData.post_status === 'schedule' && !data['past-setDate'];
            },   
          },
        },
        {
          name: 'author',
          type: 'relationship',
          relationTo: 'users', // required
          hasMany: false,
          admin: {
            className: 'post-author',
            allowCreate:false
          },
          defaultValue: ({ user }) => {
              // Check if user exists before trying to access the id
              return user ? user.id : undefined;
          }
        },
        {
          name: 'podcast_shows',
          type: 'relationship',
          label: 'Show',
          relationTo: 'sites', // required
          hasMany: false,
          filterOptions: {
            website_type: {
              equals: 'podcast'
            }
          },
          admin: {
            allowCreate: false,
            className: 'post-podcast-shows',
            placeholder: 'Select show'
          }
        },
        {
          name: 'podcast_show_category',
          type: 'relationship',
          label: 'Category',
          relationTo: 'category',
          hasMany: false,
          admin: {
            allowCreate: false,
            placeholder: 'Select a category',
            className: 'category-podcast-show',
            condition: (data: any) => {
              return data.podcast_shows; // Show when podcast_shows has any value
            }
          },
          filterOptions: ({ data, siblingData }: { data: any; siblingData: any }) => {
            const selectedShow = (data as any)?.podcast_shows || (siblingData as any)?.podcast_shows;
            
            if (!selectedShow) {
              return false;
            }
            
            return {
              podcast_shows: {
                equals: selectedShow
              }
            };
          },
          validate: async (value: any, options: any) => {
            const { data, req, operation } = options;
            
            if (!value || !data?.podcast_shows) {
              return true;
            }
            
            try {
              // Fetch the selected category
              const category = await req.payload.findByID({
                collection: 'category',
                id: value
              });
              
              if (!category) {
                return 'Selected category not found';
              }
              
              // Check if the category belongs to the selected show
              const categoryShowId = typeof category.podcast_shows === 'object' ? 
                category.podcast_shows.id : category.podcast_shows;
              const selectedShowId = typeof data.podcast_shows === 'object' ? 
                data.podcast_shows.id : data.podcast_shows;
              
              if (categoryShowId?.toString() !== selectedShowId?.toString()) {
                return `Selected category does not belong to the selected show. Category belongs to: ${categoryShowId}, Selected show: ${selectedShowId}`;
              }
              
              return true;
            } catch (error) {
              return `Error validating category selection: ${(error as Error).message}`;
            }
          }
        },
        {
          name: 'slug',
          type: 'text',
          admin: {
            condition: (data, siblingData) => {
              return data.slug && data.slug.trim().length > 0;
            },
            position: 'sidebar',
            readOnly: true,
            className: 'post-slug'
          },
        },
        {
          name: 'episodeNum', // required
          label: 'Episode',
          type: 'text', // required
          admin: {
            condition: (data, siblingData) => {
              return data.slug && data.slug.trim().length > 0;
            },
            readOnly: true,
            className: 'episode-num',
          }
        },
        {
          label: 'Tags',
          type: 'collapsible', // required
          fields: [
            // required
            {
              name: 'tags',
              type: 'relationship',
              label: false,
              relationTo: 'tags', // required
              hasMany: true,
            }
          ],
          admin: {
            className: 'collapse tags podcast-tags',
            initCollapsed: true
          }
        },
        {
          label: 'Past publish date',
          type: 'collapsible', // required
          fields: [
            // required
            {
              name: 'past-setDate',
              label: false,
              type: 'date',
              admin: {
                description: 'Only for posts in the past (WordPress)',
                date: {
                  pickerAppearance: 'dayAndTime',
                  displayFormat: 'MMMM dd, yyyy h:mm aa'
                },
                className: 'post-pubdate',
                condition: (data) => !data.publishDate, // Hide when publishDate has a value
              },
            },
            {
              name: 'pubdate-dateHideInfo',
              label: false,
              type: 'text',
              admin: {
                readOnly: true,
                description: 'Schedule post disabled. Clear publish date.',
                className: 'publish-wpdate-hide',
                condition: (data) => data.publishDate, // Show when publishDate has a value
              },
            },
          ],
          admin: {
            className: 'collapse pubdate',
            initCollapsed: true
          }
        },
      ],
    },
  ],
  admin: {
    position: 'sidebar',
    className: 'sidebar'
  }
}
]
};

export default Episode;