import { CollectionConfig } from 'payload';

const Category: CollectionConfig = {
  slug: 'category',
  admin: {
    group: 'Admin',
    useAsTitle: 'category_name',
  },
  fields: [
    {
      name: 'category_name',
      type: 'text',
      label: 'Category name',
      required: true,
    },
    {
      name: 'applicableTo',
      type: 'select',
      label: 'Applicable To',
      options: [
        { label: 'Podcast', value: 'podcast' },
        { label: 'Main', value: 'main' },
      ],
      hasMany: true, // Allow multiple if a category can belong to multiple collections
      required: true,
      admin: {
        className: 'applicableto'
      }
    },
    {
      name: 'podcast_shows',
      type: 'relationship',
      label: 'Select show',
      relationTo: 'sites',
      hasMany: false,
      filterOptions: {
        website_type: {
          equals: 'podcast'
        }
      },
      admin: {
        className: 'podcast-show-select',
        placeholder: 'No category selected',
        condition: (data) => {
          return data.applicableTo && data.applicableTo.includes('podcast');
        }
      }
    }
  ],
};

export default Category;