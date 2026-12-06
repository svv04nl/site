import { NextResponse } from 'next/server'
import { auth0Config, cookieOptions, LOGIN_COOKIE, safeReturnTo, signState } from '@/lib/auth0'

const base64url = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url')
const CONNECTIONS = ['google-oauth2', 'Username-Password-Authentication']

export async function GET(request: Request) {
  const config = auth0Config()
  const url = new URL(request.url)
  if (!config) {
    return NextResponse.redirect(new URL('/admin/login', url.origin))
  }

  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const state = base64url(crypto.getRandomValues(new Uint8Array(16)))
  const challenge = base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  )
  const returnTo = safeReturnTo(url.searchParams.get('returnTo'))

  const authorize = new URL(`https://${config.domain}/authorize`)
  authorize.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: `${url.origin}/auth/callback`,
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString()
  const connection = url.searchParams.get('connection')
  if (connection && CONNECTIONS.includes(connection)) {
    authorize.searchParams.set('connection', connection)
  }

  const response = NextResponse.redirect(authorize)
  response.cookies.set(
    LOGIN_COOKIE,
    await signState({ v: verifier, s: state, r: returnTo }, 600),
    cookieOptions(request, '/auth', 600),
  )
  return response
}
