import { auth0Config } from '@/lib/auth0'

/** RFC 9728 Protected Resource Metadata for /mcp; 404 when Auth0 is off. */
export function protectedResourceMetadata(request: Request): Response {
  const config = auth0Config()
  if (!config) {
    return new Response('Not found', { status: 404 })
  }
  return Response.json(
    {
      resource: `${new URL(request.url).origin}/mcp`,
      authorization_servers: [config.issuer],
      bearer_methods_supported: ['header'],
      scopes_supported: ['openid', 'email', 'offline_access'],
      resource_name: "SVV'04 website",
    },
    { headers: { 'Cache-Control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } },
  )
}
