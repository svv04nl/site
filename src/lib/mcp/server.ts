import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import type { Payload } from 'payload'
import { authenticate } from './auth'
import { registerCollectionTools } from './collections'
import { registerTools } from './tools'
import { registerUploadTools } from './uploads'

const unauthorized = () =>
  Response.json(
    {
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Ongeldige of ontbrekende API-sleutel.' },
      id: null,
    },
    { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } },
  )

export const methodNotAllowed = () =>
  Response.json(
    { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null },
    { status: 405, headers: { Allow: 'POST' } },
  )

/** Stateless: a fresh server and transport per request, so nothing is shared between keys. */
export async function handleMcpRequest(request: Request, payload: Payload): Promise<Response> {
  const user = await authenticate(payload, request).catch(() => null)
  if (!user) {
    return unauthorized()
  }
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
