// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GET } from '@/app/(frontend)/auth/login/route'
import { getCookie, readState, signState } from '@/lib/auth0'
import { auth0Strategy } from '@/lib/auth0-strategy'
import { safeReturnTo } from '@/lib/safe-return-to'

const env = { ...process.env }
beforeEach(() => {
  process.env.PAYLOAD_SECRET = 'test-secret'
  process.env.AUTH0_DOMAIN = 'example.eu.auth0.com'
  process.env.AUTH0_CLIENT_ID = 'client'
  process.env.AUTH0_CLIENT_SECRET = 'secret'
})
afterEach(() => {
  process.env = { ...env }
})

describe('safeReturnTo', () => {
  it('accepts site paths only', () => {
    expect(safeReturnTo('/admin/collections/posts?x=1')).toBe('/admin/collections/posts?x=1')
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'admin', '', null]) {
      expect(safeReturnTo(bad)).toBe('/admin')
    }
  })
})

describe('signState / readState', () => {
  it('round-trips and rejects tampering', async () => {
    const token = await signState({ sub: '7' }, 60)
    expect((await readState(token))?.sub).toBe('7')
    expect(await readState(token.slice(0, -2) + 'xx')).toBeNull()
    expect(await readState(undefined)).toBeNull()
    expect(await readState(await signState({ sub: '7' }, -10))).toBeNull()
  })
})

describe('GET /auth/login', () => {
  it('redirects to Auth0 with PKCE and sets the login cookie', async () => {
    const response = await GET(
      new Request('https://svv04.nl/auth/login?returnTo=/admin/x&connection=google-oauth2'),
    )
    const location = new URL(response.headers.get('location')!)
    expect(location.origin + location.pathname).toBe('https://example.eu.auth0.com/authorize')
    expect(location.searchParams.get('redirect_uri')).toBe('https://svv04.nl/auth/callback')
    expect(location.searchParams.get('code_challenge_method')).toBe('S256')
    expect(location.searchParams.get('connection')).toBe('google-oauth2')

    const cookie = getCookie(response.headers.get('set-cookie'), 'svv04-auth')
    const state = await readState(cookie)
    expect(state?.s).toBe(location.searchParams.get('state'))
    expect(state?.r).toBe('/admin/x')
  })

  it('drops unknown connections and unsafe returnTo, and falls back without config', async () => {
    const response = await GET(
      new Request('http://localhost:3000/auth/login?returnTo=//evil.com&connection=other'),
    )
    const location = new URL(response.headers.get('location')!)
    expect(location.searchParams.has('connection')).toBe(false)
    expect((await readState(getCookie(response.headers.get('set-cookie'), 'svv04-auth')))?.r).toBe(
      '/admin',
    )

    delete process.env.AUTH0_DOMAIN
    const off = await GET(new Request('https://svv04.nl/auth/login'))
    expect(off.headers.get('location')).toBe('https://svv04.nl/admin/login')
  })
})

describe('auth0 strategy', () => {
  const run = async (cookie: string | null, found: unknown = { id: 7, email: 'a@b.nl' }) => {
    const headers = new Headers(cookie ? { cookie } : {})
    const payload = {
      findByID: async () => {
        if (!found) {
          throw new Error('not found')
        }
        return found
      },
    }
    return auth0Strategy.authenticate({ headers, payload } as never)
  }

  it('returns no user without or with a bad cookie', async () => {
    expect((await run(null)).user).toBeNull()
    expect((await run('svv04-session=garbage')).user).toBeNull()
  })

  it('returns the user for a valid cookie, and null if the user is gone', async () => {
    const cookie = `svv04-session=${await signState({ sub: '7' }, 60)}`
    const { user } = await run(cookie)
    expect(user).toMatchObject({ id: 7, collection: 'users', _strategy: 'auth0' })
    expect((await run(cookie, null)).user).toBeNull()
  })
})
