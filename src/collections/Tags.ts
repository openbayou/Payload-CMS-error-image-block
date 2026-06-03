import { CollectionConfig } from 'payload';

const Tag: CollectionConfig = {
  slug: 'tags',
  admin: {
    group: 'Admin',
    useAsTitle: 'Tags',
  },
  fields: [
    {
      name: 'Tags',
      type: 'text',
      label: 'tags',
      required: true,
    },
  ],
};

export default Tag;