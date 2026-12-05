import { NextResponse, type NextRequest } from 'next/server'
import {
  ACCESS_COOKIE,
  ACCESS_PATH,
  accessToken,
  getAccessCode,
  isGatedPath,
  safeEqual,
} from '@/lib/access-gate'
import { siteEnv } from '@/lib/site-env'

export async function proxy(request: NextRequest) {
  const response = await gate(request)
  // Previews op preview.svv04.nl blijven uit zoekmachines; op workers.dev doet Cloudflare dit zelf.
  if (siteEnv() === 'preview') {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return response
}

// Zet de tribune-actie achter de toegangscode uit SITE_ACCESS_CODE (zie lib/access-gate.ts).
async function gate(request: NextRequest) {
  // MCP keys are only for /api/mcp. Payload would also accept them as a login on the rest of the
  // API ("payload-mcp-api-keys API-Key ..."), past the per-key MCP permissions.
  if (request.headers.get('authorization')?.startsWith('payload-mcp-api-keys ')) {
    return NextResponse.json({ error: 'MCP keys only work on /api/mcp' }, { status: 401 })
  }

  const code = getAccessCode()
  if (!code) {
    return NextResponse.next()
  }

  const { pathname, search } = request.nextUrl
  if (!isGatedPath(pathname)) {
    return NextResponse.next()
  }

  const cookie = request.cookies.get(ACCESS_COOKIE)?.value
  if (cookie && safeEqual(cookie, await accessToken(code))) {
    return NextResponse.next()
  }

  // De API krijgt geen doorverwijzing naar een HTML-pagina.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Toegangscode nodig' }, { status: 403 })
  }

  const url = request.nextUrl.clone()
  url.pathname = ACCESS_PATH
  url.search = ''
  if (pathname !== '/') {
    url.searchParams.set('next', `${pathname}${search}`)
  }

  const response = NextResponse.redirect(url)
  // Zoekmachines en tussenliggende caches mogen de poort niet onthouden.
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
