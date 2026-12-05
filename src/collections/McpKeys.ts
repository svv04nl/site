import type { Access, CollectionConfig } from 'payload'

// Without this every logged-in editor could make a key for an admin account.
const isAdmin: Access = ({ req: { user } }) => user?.collection === 'users' && user.role === 'admin'

// Same slug and table as the former @payloadcms/plugin-mcp key collection, so existing keys keep
// working. Rights follow the linked user; see src/lib/mcp.
export const McpKeys: CollectionConfig = {
  slug: 'payload-mcp-api-keys',
  labels: { singular: 'API key', plural: 'API keys' },
  admin: {
    description: 'Sleutels waarmee Claude namens een gebruiker nieuws en pagina’s kan bewerken.',
    group: 'MCP',
    useAsTitle: 'label',
    components: { beforeList: ['/components/admin/ClaudeSetup#ClaudeSetup'] },
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  auth: { disableLocalStrategy: true, useAPIKey: true },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { description: 'Claude werkt namens deze gebruiker en heeft dezelfde rechten.' },
    },
    {
      name: 'label',
      type: 'text',
      admin: { description: 'Een herkenbare naam voor de key.' },
    },
    {
      name: 'description',
      type: 'text',
      admin: { description: 'Waar de key voor dient.' },
    },
  ],
}
