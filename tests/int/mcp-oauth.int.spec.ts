// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createFakePayload } from '../helpers/fake-payload'

const keys = await generateKeyPair('RS256')
// verifyAuth0Jwt fetches a JWKS over the network; serve our own key instead.
vi.mock('jose', async (orig) => ({
  ...(await orig<typeof import('jose')>()),
  createRemoteJWKSet: () => async () => keys.publicKey,
}))

const { authenticate } = await import('@/lib/mcp/auth')
const { handleMcpRequest } = await import('@/lib/mcp/server')
const { GET: metadata } =
  await import('@/app/(frontend)/.well-known/oauth-protected-resource/mcp/route')

const ISSUER = 'https://svv04.eu.auth0.com/'
const AUD = 'http://x/mcp'
const editor = { id: 7, role: 'editor', email: 'e@svv04.nl' }

const token = (claims: Record<string, unknown> = {}, aud: string = AUD) =>
  new SignJWT({
    'https://svv04.nl/email': 'E@svv04.nl',
    'https://svv04.nl/email_verified': true,
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(ISSUER)
    .setAudience(aud)
    .setExpirationTime('5m')
    .sign(keys.privateKey)

const req = (bearer: string, url = 'http://x/mcp') =>
  new Request(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${bearer}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  })

const saved = { ...process.env }
beforeAll(() => {
  process.env.AUTH0_DOMAIN = 'svv04.eu.auth0.com'
  process.env.AUTH0_CLIENT_ID = 'id'
  process.env.AUTH0_CLIENT_SECRET = 'secret'
})
afterAll(() => {
  process.env = saved
})

describe('MCP with an Auth0 access token', () => {
  const payload = () => createFakePayload({ users: [editor] }) as any

  it('finds the user by email (also on /api/mcp)', async () => {
    const t = await token()
    expect(await authenticate(payload(), req(t))).toMatchObject({ user: { id: 7 } })
    expect(await authenticate(payload(), req(t, 'http://x/api/mcp'))).toMatchObject({
      user: { id: 7 },
    })
  })

  it('rejects a wrong audience and an unverified email', async () => {
    expect(await authenticate(payload(), req(await token({}, 'http://x/other')))).toMatchObject({
      user: null,
      reason: 'invalid_token',
    })
    const unverified = await token({ 'https://svv04.nl/email_verified': false })
    expect(await authenticate(payload(), req(unverified))).toMatchObject({
      reason: 'invalid_token',
    })
  })

  it('reports a valid token without an account, in a 401 with the challenge', async () => {
    const res = await handleMcpRequest(
      req(await token({ 'https://svv04.nl/email': 'ander@x.nl' })),
      payload(),
    )
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toBe(
      'Bearer resource_metadata="http://x/.well-known/oauth-protected-resource/mcp", error="invalid_token"',
    )
    expect((await res.json()).error.message).toContain('geen website-account voor ander@x.nl')
  })

  it('answers a request without token with the challenge but no error', async () => {
    const res = await handleMcpRequest(
      new Request('http://x/mcp', { method: 'POST', body: '{}' }),
      payload(),
    )
    expect(res.headers.get('www-authenticate')).toBe(
      'Bearer resource_metadata="http://x/.well-known/oauth-protected-resource/mcp"',
    )
  })

  it('sends a non-JWT bearer down the API-key path', async () => {
    const p = payload()
    p.auth = vi.fn(async () => ({ user: null }))
    expect(await authenticate(p, req('geheim'))).toMatchObject({ user: null })
    expect(p.auth).toHaveBeenCalled()
  })

  it('serves the protected resource metadata, 404 without Auth0', async () => {
    const res = metadata(new Request('http://x/.well-known/oauth-protected-resource/mcp'))
    expect(await res.json()).toEqual({
      resource: 'http://x/mcp',
      authorization_servers: [ISSUER],
      bearer_methods_supported: ['header'],
      scopes_supported: ['openid', 'email', 'offline_access'],
      resource_name: "SVV'04 website",
    })
    delete process.env.AUTH0_DOMAIN
    expect(metadata(new Request('http://x/')).status).toBe(404)
    process.env.AUTH0_DOMAIN = 'svv04.eu.auth0.com'
  })
})
