import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import type { Payload } from 'payload'
import { auth0Config } from '@/lib/auth0'
import { authenticate, type McpAuth } from './auth'
import { registerCollectionTools } from './collections'
import { registerTools } from './tools'
import { registerUploadTools } from './uploads'

const unauthorized = (request: Request, auth: Extract<McpAuth, { user: null }>) => {
  const origin = new URL(request.url).origin
  const challenge = ['Bearer']
  if (auth0Config()) {
    challenge.push(`resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp"`)
    if (auth.reason !== 'no_token') {
      challenge.push('error="invalid_token"')
    }
  }
  const message =
    auth.reason === 'no_account' && auth.email
      ? `Er is geen website-account voor ${auth.email}. Vraag een beheerder om een account aan te maken.`
      : 'Ongeldige of ontbrekende API-sleutel.'
  return Response.json(
    { jsonrpc: '2.0', error: { code: -32001, message }, id: null },
    {
      status: 401,
      // Bearer, then params comma-separated (RFC 6750): "Bearer a=b, c=d"
      headers: {
        'WWW-Authenticate':
          challenge[0] + (challenge.length > 1 ? ` ${challenge.slice(1).join(', ')}` : ''),
      },
    },
  )
}

export const methodNotAllowed = () =>
  Response.json(
    { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null },
    { status: 405, headers: { Allow: 'POST' } },
  )

/** Stateless: a fresh server and transport per request, so nothing is shared between keys. */
export async function handleMcpRequest(request: Request, payload: Payload): Promise<Response> {
  const auth = await authenticate(payload, request).catch(
    (): McpAuth => ({ user: null, reason: 'invalid_token' }),
  )
  if (!auth.user) {
    return unauthorized(request, auth)
  }
  const { user } = auth
  const server = new McpServer({ name: 'svv04', version: '1.0.0' })
  const ctx = { payload, config: payload.config, user, origin: new URL(request.url).origin }
  registerTools(server, ctx)
  registerCollectionTools(server, ctx)
  registerUploadTools(server, ctx)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })
  await server.connect(transport)
  return transport.handleRequest(request)
}
