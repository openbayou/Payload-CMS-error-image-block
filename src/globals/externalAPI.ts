import { GlobalConfig, Access } from 'payload';

const isSuperAdmin = (user: any): boolean => {
  return user?.roles?.includes('super-admin') || false;
};

const externalAPI: GlobalConfig = {
  slug: 'externalAPI',
  label: 'External API',
  admin: {
    group: 'Admin',
  },
  access: {
    read: ({ req }) => {
      // Check if user exists
      if (!req.user) return false;
      
      // Check if user has super-admin role
      return isSuperAdmin(req.user);
    },
    update: ({ req }) => {
      // Check if user exists
      if (!req.user) return false;
      
      // Check if user has super-admin role
      return isSuperAdmin(req.user);
    }
  },
  fields: [
    {
      name: 'apiSettings',
      label: false,
      type: 'group', // Groups the fields together
      fields: [
        {
          name: 'iFramely_alert',
          type: 'text',
          label: 'iFramely API',
          admin: {
            style: { padding: '20px', borderTop: '1px solid var(--theme-elevation-100)', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)', marginBottom: '0'}, // Custom styling for the group
            readOnly: true,
          },
          defaultValue: 'Please enter the server key instead of client hash. If you keep getting 403 errors, it`s because you`ve entered the client hash.',
        },
        {
          name: 'iframely_api',
          label: 'openbayou.com',
          type: 'text',
          admin: {
            style: { paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)', marginBottom: '0'}, // Custom styling for the group
          }
        },
        {
          name: 'iframely_api_second',
          label: 'dailybayou.com',
          type: 'text',
          admin: {
            style: { paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderBottom: '1px solid var(--theme-elevation-100)', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
          }
        },
        {
          name: 'youtube_api',
          label: 'YouTube API',
          type: 'text',
          admin: {
            style: { padding: '20px', border: '1px solid var(--theme-elevation-100)', marginBottom: '25px' }, // Custom styling for the group
          }
        },
        {
          name: 'twitch_api',
          label: 'Twitch client ID',
          type: 'text',
          admin: {
            style: { padding: '20px', borderTop: '1px solid var(--theme-elevation-100)', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)', marginBottom: '0'}, // Custom styling for the group
          }
        },
        {
          name: 'twitch_api_secret',
          label: 'Twitch secret key',
          type: 'text',
          admin: {
            style: { paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderBottom: '1px solid var(--theme-elevation-100)', borderLeft: '1px solid var(--theme-elevation-100)', borderRight: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
          }
        },
        {
          name: 'fb_api',
          label: 'Facebook access token',
          type: 'text',
          admin: {
            style: { padding: '20px', border: '1px solid var(--theme-elevation-100)' }, // Custom styling for the group
          }
        },
      ]
    }
  ]
};

export default externalAPI;