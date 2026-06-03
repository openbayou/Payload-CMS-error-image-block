import { CollectionConfig } from 'payload';
import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import { postSettings } from '@/blocks/postSettings';
import { blockLink } from '@/blocks/blockLink';
import { blockImage } from '@/blocks/blockImage';
import { blockBeforeAndAfter } from '@/blocks/blockBeforeAndAfter';
import { blockSideImage } from '@/blocks/blockSideImage';
import { blockVideo } from '@/blocks/blockVideo';
import { blockAudio } from '@/blocks/blockAudio';
import { blockSocial } from '@/blocks/blockSocial';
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

function generateSlug(title: string): string {
  if (!title) return '';
  
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Helper function to format post ID with hyphens
function formatPostId(id: string): string {
  if (!id) return '';
  
  // Split the ID into chunks of 4 characters and join with hyphens
  return id.match(/.{1,4}/g)?.join('-') || '';
}

// Helper function to generate complete slug with ID
function generateSlugWithId(title: string, id: string): string {
  const baseSlug = generateSlug(title);
  const formattedId = formatPostId(id);
  
  if (!baseSlug && !formattedId) return '';
  if (!baseSlug) return formattedId;
  if (!formattedId) return baseSlug;
  
  return `${baseSlug}-${formattedId}`;
}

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

// Helper function to move media files to assets folder (for audio files)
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
      try {
        await payload.update({
          collection: 'media',
          id: mediaId,
          data: { filename: newRelativePath },
        });
      } catch (updateError) {
        // If update fails, move file back to prevent orphaned files
        if (fs.existsSync(newPath)) {
          fs.renameSync(newPath, currentPath);
        }
        throw updateError;
      }
    }
  } catch (error) {
    console.error('Error moving media file to assets folder:', error);
  }
}

// Helper function to check if a media file is audio
async function isAudioFile(payload: any, mediaId: string): Promise<boolean> {
  try {
    const media = await payload.findByID({
      collection: 'media',
      id: mediaId,
      disableErrors: true, // returns null instead of throwing on 404
    });

    if (!media || !media.mimeType) return false;

    return media.mimeType.startsWith('audio/');
  } catch (error) {
    if ((error as any)?.status === 404) return false;
    console.error('Error checking if file is audio:', error);
    return false;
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

  // Check content blocks for media (images, audio, etc.)
  if (data.content && data.content.root && data.content.root.children) {
    function traverseContent(nodes: any[]): void {
      nodes.forEach(node => {
        if (node.type === 'block' && node.fields) {
          // Check for all media fields in blocks (image, audio, etc.)
          Object.entries(node.fields).forEach(([key, field]: [string, any]) => {
            // Check if it's a media ID (MongoDB ObjectId format)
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

const Article: CollectionConfig = {
  slug: 'post',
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
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data;
        
        // For create operations ONLY, generate an ID early and create slug with title + formatted ID
        if (operation === 'create' && !data.id && !data.slug) {
          // Generate a new ObjectId that will be used as the document ID
          const newId = new ObjectId().toString();
          data.id = newId;
          
          // Create slug with title and formatted ID (with hyphens) - ONLY once during creation
          const titleSlug = data.title ? generateSlug(data.title) : '';
          const formattedId = formatPostId(newId);
          data.slug = titleSlug ? `${titleSlug}-${formattedId}` : formattedId;
        }
        
        // For update operations, DO NOT change the slug - preserve existing links
        // The slug remains unchanged to avoid breaking links
        
        return data;
      }
    ],
    beforeChange: [
      async ({ data, req, operation }) => {
        if (!data) return data;
        
        // Skip filtering for admin panel
        if (req?.url?.includes('/admin')) {
          return data;
        }

        // For create operations
        if (operation === 'create') {
          const customDate = data.publishDate || data['past-setDate'];
          if (customDate) {
            data.createdAt = new Date(customDate);
          }
        }
        
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req, operation }) => {
        if (!doc || !req) return;
        
        try {
          // Extract all media IDs from the document
          const mediaIds = extractMediaIds(doc);
          
          if (mediaIds.length === 0) return;
          
          // Separate audio files from image files
          const audioIds: string[] = [];
          const imageIds: string[] = [];
          
          for (const mediaId of mediaIds) {
            const isAudio = await isAudioFile(req.payload, mediaId);
            if (isAudio) {
              audioIds.push(mediaId);
            } else {
              imageIds.push(mediaId);
            }
          }
          
          // Move audio files to assets folder
          for (const audioId of audioIds) {
            await moveMediaToAssetsFolder(req.payload, audioId);
          }
          
          // Move image files to date folders (only if date is set)
          const targetDate = doc.publishDate || doc['past-setDate'];
          if (targetDate && imageIds.length > 0) {
            for (const imageId of imageIds) {
              await moveMediaToDateFolder(req.payload, imageId, new Date(targetDate));
            }
          }

          // Handle scheduling logic
          if (doc.post_status === 'schedule' && doc.publishDate) {
            const publishDate = new Date(doc.publishDate);
            const now = new Date();

            if (publishDate > now && req.payload.jobs && typeof req.payload.jobs.queue === 'function') {
              try {
                await req.payload.jobs.queue({
                  task: 'publishScheduledPost',
                  input: { postId: doc.id },
                  runAt: publishDate,
                } as any);
              } catch (jobError) {
                console.error('Failed to create job:', jobError);
              }
            }
          }
        } catch (error) {
          console.error('Error in afterChange hook:', error);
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
      name: 'postSettings',
      admin: {
        className: 'post-settings',
        initCollapsed: false,
        isSortable: false,
      },
      type: 'blocks',
      label: false,
      blocks: [postSettings],
      minRows: 1,
      maxRows: 1,
      defaultValue: [
        {
          blockType: 'postSettings',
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
                blockAudio,
                blockBeforeAndAfter,
                blockImage,
                blockLink,
                blockSideImage,
                blockSocial,
                blockVideo,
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
              name: 'slug',
              label: 'Slug',
              type: 'text',
              admin: {
                readOnly: true, // Make read-only since it's auto-generated
                className: 'post-slug',
                condition: (data, siblingData) => {
                  return data.slug && data.slug.trim().length > 0;
                }
              },
            },
            {
              label: 'Category',
              type: 'collapsible', // required
              fields: [
                // required
                {
                  name: 'category',
                  type: 'relationship',
                  label: false,
                  relationTo: 'category', // required
                  hasMany: false,
                  filterOptions: () => {
                    return {
                      applicableTo: { contains: 'main' }
                    }
                  },
                  admin: {
                    placeholder: 'No category selected'
                  }
                },
              ],
              admin: {
                className: 'collapse category',
                initCollapsed: true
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
                className: 'collapse tags',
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
  ],
};

export default Article;