import type { Access, CollectionConfig, Endpoint, FieldAccess } from 'payload'
import { auth0Strategy } from '@/lib/auth0-strategy'

const isAdmin = ({ req: { user } }: { req: { user: any } }) => user?.role === 'admin'

// Admins manage every account; an editor only sees and edits their own.
const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) {
    return false
  }
  if (user.collection === 'users' && user.role === 'admin') {
    return true
  }
  return { id: { equals: user.id } }
}

// Without this an editor could make themselves admin by editing their own account.
const adminOnlyField: FieldAccess = ({ req: { user } }) =>
  user?.collection === 'users' && user.role === 'admin'

// The admin refreshes the session after you save your own account. A user logged in through Auth0
// has no Payload session to refresh (the default would answer 403 and log them out), so for
// them the answer is simply "fine"; everyone else gets Payload's own handler.
const refreshToken: Endpoint = {
  path: '/refresh-token',
  method: 'post',
  handler: (req) => {
    if ((req.user as { _strategy?: string } | null)?._strategy === 'auth0') {
      return Response.json({ user: req.user, collection: 'users', strategy: 'auth0' })
    }
    const original = req.payload.collections.users.config.endpoints
    const fallback = (original || []).find(
      (endpoint) =>
        endpoint !== refreshToken &&
        endpoint.path === '/refresh-token' &&
        endpoint.method === 'post',
    )
    return fallback ? fallback.handler(req) : Response.json({}, { status: 403 })
  },
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Gebruiker',
    plural: 'Gebruikers',
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: { strategies: [auth0Strategy] },
  endpoints: [refreshToken],
  access: {
    read: adminOrSelf,
    create: isAdmin,
    update: adminOrSelf,
    delete: isAdmin,
  },
  fields: [
    // Email added by default
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      defaultValue: 'editor',
      required: true,
      saveToJWT: true,
      access: {
        create: adminOnlyField,
        update: adminOnlyField,
      },
    },
  ],
}
