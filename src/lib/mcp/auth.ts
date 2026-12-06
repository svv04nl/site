import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import {
  auth0Config,
  EMAIL_CLAIM,
  EMAIL_VERIFIED_CLAIM,
  findUserByEmail,
  verifyAuth0Jwt,
} from '@/lib/auth0'

const KEYS = 'payload-mcp-api-keys'

export type McpAuth =
  | { user: User }
  // no_token: nothing usable sent; invalid_token: rejected; no_account: valid Auth0 login, no Payload user
  | { user: null; reason: 'no_token' | 'invalid_token' | 'no_account'; email?: string }

const JWT = /^[\w-]+\.[\w-]+\.[\w-]+$/

async function authenticateJwt(
  payload: Payload,
  request: Request,
  token: string,
): Promise<McpAuth> {
  const config = auth0Config()!
  try {
    const claims = await verifyAuth0Jwt(config, token, `${new URL(request.url).origin}/mcp`)
    const email = claims[EMAIL_CLAIM]
    if (typeof email !== 'string' || claims[EMAIL_VERIFIED_CLAIM] !== true) {
      return { user: null, reason: 'invalid_token' }
    }
    const user = await findUserByEmail(payload, email)
    return user ? { user } : { user: null, reason: 'no_account', email }
  } catch (error) {
    // Expired, wrong audience or a JWKS problem; the reason helps when a connector won't connect.
    console.warn('MCP: Auth0 token rejected:', error instanceof Error ? error.message : error)
    return { user: null, reason: 'invalid_token' }
  }
}

/** An Auth0 access token (JWT) when Auth0 is configured, otherwise an API key. */
export async function authenticate(payload: Payload, request: Request): Promise<McpAuth> {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token) {
    return { user: null, reason: 'no_token' }
  }
  if (JWT.test(token) && auth0Config()) {
    return authenticateJwt(payload, request, token)
  }
  const user = await authenticateKey(payload, token)
  return user ? { user } : { user: null, reason: 'invalid_token' }
}

/**
 * Turns `Authorization: Bearer <key>` into the user the key is linked to, or null.
 * Payload's own API-key strategy does the lookup (HMAC of the key). Turning a key off
 * clears its apiKeyIndex (baseFields/apiKey.js), so a disabled key no longer matches;
 * the enableAPIKey check below is a second guard.
 */
async function authenticateKey(payload: Payload, key: string): Promise<User | null> {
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
