import config from '@payload-config'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'
import { safeEqual } from '@/lib/access-gate'
import {
  auth0Config,
  cookieOptions,
  findUserByEmail,
  getCookie,
  LOGIN_COOKIE,
  readState,
  SESSION_COOKIE,
  SESSION_SECONDS,
  signState,
  verifyAuth0Jwt,
} from '@/lib/auth0'

class LoginError extends Error {
  constructor(public code: 'geen-account' | 'niet-geverifieerd' | 'mislukt') {
    super(code)
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const fail = (code: string) => {
    const response = NextResponse.redirect(new URL(`/admin/login?auth0=${code}`, url.origin))
    response.cookies.delete({ name: LOGIN_COOKIE, path: '/auth' })
    return response
  }

  try {
    const auth0 = auth0Config()
    const login = await readState(getCookie(request.headers.get('cookie'), LOGIN_COOKIE))
    const code = url.searchParams.get('code')
    if (!auth0 || !login || !code || url.searchParams.get('error')) {
      throw new LoginError('mislukt')
    }
    if (!safeEqual(String(login.s), url.searchParams.get('state') ?? '')) {
      throw new LoginError('mislukt')
    }

    const tokenResponse = await fetch(`https://${auth0.domain}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: auth0.clientId,
        client_secret: auth0.clientSecret,
        code,
        code_verifier: String(login.v),
        redirect_uri: `${url.origin}/auth/callback`,
      }),
    })
    if (!tokenResponse.ok) {
      throw new Error(`Auth0 token endpoint: ${tokenResponse.status}`)
    }
    const { id_token: idToken } = (await tokenResponse.json()) as { id_token?: string }
    const claims = await verifyAuth0Jwt(auth0, String(idToken), auth0.clientId)

    if (typeof claims.email !== 'string') {
      throw new LoginError('mislukt')
    }
    if (claims.email_verified !== true) {
      throw new LoginError('niet-geverifieerd')
    }
    const user = await findUserByEmail(await getPayload({ config }), claims.email)
    if (!user) {
      throw new LoginError('geen-account')
    }

    const response = NextResponse.redirect(new URL(String(login.r || '/admin'), url.origin))
    response.cookies.set(
      SESSION_COOKIE,
      await signState({ sub: String(user.id) }, SESSION_SECONDS),
      cookieOptions(request, '/', SESSION_SECONDS),
    )
    response.cookies.delete({ name: LOGIN_COOKIE, path: '/auth' })
    return response
  } catch (error) {
    if (error instanceof LoginError) {
      return fail(error.code)
    }
    console.error('Auth0 login failed', error)
    return fail('mislukt')
  }
}
