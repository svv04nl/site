import type { Payload } from 'payload'
import type { User } from '@/payload-types'

const KEYS = 'payload-mcp-api-keys'

/**
 * Turns `Authorization: Bearer <key>` into the user the key is linked to, or null.
 * Payload's own API-key strategy does the lookup (HMAC of the key). Turning a key off
 * clears its apiKeyIndex (baseFields/apiKey.js), so a disabled key no longer matches;
 * the enableAPIKey check below is a second guard.
 */
export async function authenticate(payload: Payload, request: Request): Promise<User | null> {
  const key = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!key) {
    return null
  }
  const { user: keyDoc } = await payload.auth({
    headers: new Headers({ Authorization: `${KEYS} API-Key ${key}` }),
  })
  const record = keyDoc as {
    collection?: string
    enableAPIKey?: boolean
    user?: number | { id: number }
  } | null
  if (!record || record.collection !== KEYS || record.enableAPIKey === false || !record.user) {
    return null
  }
  const userId = typeof record.user === 'object' ? record.user.id : record.user
  // Internal lookup of the linked account; everything done for the client runs as this user.
  const user = await payload
    .findByID({ collection: 'users', id: userId, depth: 0 })
    .catch(() => null)
  return user ? ({ ...user, collection: 'users' } as User) : null
}
