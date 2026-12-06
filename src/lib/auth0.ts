import { createRemoteJWKSet, jwtVerify, SignJWT, type JWTPayload } from 'jose'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'

// Auth0 (tenant svv04.eu.auth0.com) is the login for the admin and for Claude over MCP. Payload
// keeps the accounts and roles; Auth0 only says who someone is, and we match on verified email.
// Without all three settings the Auth0 login is off and only the password login works.
export type Auth0Config = { domain: string; clientId: string; clientSecret: string; issuer: string }

export function auth0Config(): Auth0Config | null {
  const {
    AUTH0_DOMAIN: domain,
    AUTH0_CLIENT_ID: clientId,
    AUTH0_CLIENT_SECRET: clientSecret,
  } = process.env
  if (!domain || !clientId || !clientSecret) {
    return null
  }
  return { domain, clientId, clientSecret, issuer: `https://${domain}/` }
}

// The custom claims the post-login Action in Auth0 ("E-mail in access token") adds to access tokens.
export const EMAIL_CLAIM = 'https://svv04.nl/email'
export const EMAIL_VERIFIED_CLAIM = 'https://svv04.nl/email_verified'

const jwksByIssuer = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
const jwks = (issuer: string) => {
  let set = jwksByIssuer.get(issuer)
  if (!set) {
    set = createRemoteJWKSet(new URL(`${issuer}.well-known/jwks.json`))
    jwksByIssuer.set(issuer, set)
  }
  return set
}

/** Verifies an Auth0-signed JWT (ID token or access token) for the given audience. */
export async function verifyAuth0Jwt(
  config: Auth0Config,
  token: string,
  audience: string,
): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, jwks(config.issuer), {
    issuer: config.issuer,
    audience,
    algorithms: ['RS256'],
  })
  return payload
}

/** The Payload account for a verified email address, or null. Payload stores emails lowercase. */
export async function findUserByEmail(payload: Payload, email: string): Promise<User | null> {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email.trim().toLowerCase() } },
    limit: 1,
    depth: 0,
  })
  return docs[0] ? ({ ...docs[0], collection: 'users' } as User) : null
}

// Our own session cookie after an Auth0 login, read by the "auth0" strategy on Users.
export const SESSION_COOKIE = 'svv04-session'
export const SESSION_SECONDS = 7 * 24 * 60 * 60

const sessionKey = async () =>
  new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`auth0-session:${process.env.PAYLOAD_SECRET ?? ''}`),
    ),
  )

/** A signed token for the session cookie and for short-lived login state (PKCE, return path). */
export async function signState(claims: Record<string, unknown>, seconds: number): Promise<string> {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${seconds}s`)
    .sign(await sessionKey())
}

export async function readState(token: string | undefined): Promise<JWTPayload | null> {
  if (!token) {
    return null
  }
  try {
    const { payload } = await jwtVerify(token, await sessionKey(), { algorithms: ['HS256'] })
    return payload
  } catch {
    return null
  }
}

/** Reads one cookie from a Cookie header. */
export function getCookie(cookieHeader: string | null, name: string): string | undefined {
  for (const part of (cookieHeader ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) {
      return decodeURIComponent(value.join('='))
    }
  }
  return undefined
}

export { safeReturnTo } from '@/lib/safe-return-to'

export const LOGIN_COOKIE = 'svv04-auth'
export const cookieOptions = (request: Request, path: string, maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: new URL(request.url).protocol === 'https:',
  path,
  maxAge,
})
