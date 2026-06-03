import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    group: 'Admin',
    useAsTitle: 'user_name',
  },
  auth: true,
  fields: [
    {
      name: 'user_name', // required
      label: 'Name',
      type: 'text', // required
      required: true,
    },
    {
      name: 'user_nickname', // required
      label: 'Nickname',
      type: 'text', // required
      required: true,
    },
    {
      name: 'user_author', // required
      label: 'Author biograpgy',
      type: 'textarea', // required
      required: true,
    },
    {
      name: 'roles',
      label: 'Roles',
      type: 'select',
      hasMany: true,
      admin: {
        readOnly: true,
      },
      defaultValue: ['user'], // Add a default value
      required: false, // Make it optional
      options: [
        {
          label: 'Super Admin',
          value: 'super-admin',
        },
        {
          label: 'Admin',
          value: 'admin',
        },
        {
          label: 'Editor',
          value: 'editor',
        },
        {
          label: 'User',
          value: 'user',
        },
      ],
    }
  ],
}
