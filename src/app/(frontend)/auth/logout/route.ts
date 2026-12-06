import { NextResponse } from 'next/server'
import { auth0Config, SESSION_COOKIE } from '@/lib/auth0'

export async function GET(request: Request) {
  const { origin } = new URL(request.url)
  const config = auth0Config()
  const login = `${origin}/admin/login`
  const target = config
    ? `https://${config.domain}/v2/logout?${new URLSearchParams({ client_id: config.clientId, returnTo: login })}`
    : login
  const response = NextResponse.redirect(target)
  response.cookies.delete(SESSION_COOKIE)
  response.cookies.delete('payload-token') // also ends a password login
  return response
}
