import type { AuthStrategy } from 'payload'
import { getCookie, readState, SESSION_COOKIE } from '@/lib/auth0'

// Logged in through Auth0: our own signed cookie (set by /auth/callback) names the Payload user.
export const auth0Strategy: AuthStrategy = {
  name: 'auth0',
  authenticate: async ({ headers, payload }) => {
    // SameSite=lax still sends the cookie from *.preview.svv04.nl (same site); Payload's own cookie
    // has its csrf check for that, this is ours: a request from another origin gets no session.
    const origin = headers.get('origin')
    if (origin && origin !== 'null' && new URL(origin).host !== headers.get('host')) {
      return { user: null }
    }
    const claims = await readState(getCookie(headers.get('cookie'), SESSION_COOKIE))
    if (!claims?.sub) {
      return { user: null }
    }
    try {
      const user = await payload.findByID({ collection: 'users', id: claims.sub, depth: 0 })
      return { user: { ...user, collection: 'users', _strategy: 'auth0' } }
    } catch {
      return { user: null }
    }
  },
}
