// Local stdio server for Claude Desktop that passes every MCP message on to the site's
// /api/mcp with the API key. Claude Desktop's own connectors cannot send that header.
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const site = process.env.SVV04_URL || 'https://svv04.nl'
const key = process.env.SVV04_KEY?.trim()
if (!key) {
  console.error("[svv04] No API key set. Fill it in under Settings > Extensions > SVV'04.")
  process.exit(1)
}

const remote = new StreamableHTTPClientTransport(new URL('/api/mcp', site), {
  requestInit: { headers: { Authorization: `Bearer ${key}` } },
})
const local = new StdioServerTransport()

local.onmessage = (message) => {
  remote.send(message).catch((error) => {
    console.error('[svv04]', error)
    // Answer the request, otherwise Claude waits until it times out.
    if ('id' in message) {
      const text = String(error?.message ?? error)
      const hint = /401|Unauthorized/.test(text) ? ' The API key is wrong or switched off.' : ''
      local.send({
        jsonrpc: '2.0',
        id: message.id,
        error: { code: -32000, message: `SVV'04 site: ${text}${hint}` },
      })
    }
  })
}
remote.onmessage = (message) => local.send(message)
remote.onerror = (error) => console.error('[svv04]', error)
local.onclose = () => remote.close().finally(() => process.exit(0))

await remote.start()
await local.start()
