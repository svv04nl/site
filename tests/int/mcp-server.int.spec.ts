// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createFakePayload } from '../helpers/fake-payload'

// The editor config needs the real sanitized config; the tool logic does not.
vi.mock('@/lib/mcp/markdown', () => ({
  contentEditorConfig: () => ({}),
  fromMarkdown: (md: string) => ({ root: { children: [], md } }),
  toMarkdown: () => 'tekst',
}))

const { handleMcpRequest } = await import('@/lib/mcp/server')

const KEY = 'geheim'
const editor = { id: 7, role: 'editor', email: 'e@svv04.nl' }

function setup(
  keyDoc: Record<string, unknown> | null = { collection: 'payload-mcp-api-keys', user: 7 },
) {
  const payload = createFakePayload({ users: [editor], posts: [] }) as any
  payload.auth = vi.fn(async ({ headers }: { headers: Headers }) => ({
    user: headers.get('authorization') === `payload-mcp-api-keys API-Key ${KEY}` ? keyDoc : null,
  }))
  return payload
}

const call = (payload: any, name: string, args: unknown, auth: string | null = `Bearer ${KEY}`) =>
  handleMcpRequest(
    new Request('http://x/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(auth ? { authorization: auth } : {}),
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    }),
    payload,
  )

describe('MCP auth', () => {
  it('answers 401 without a header, with a wrong key and for a disabled key', async () => {
    expect((await call(setup(), 'list_teams', {}, null)).status).toBe(401)
    expect((await call(setup(), 'list_teams', {}, 'Bearer fout')).status).toBe(401)
    const disabled = setup({ collection: 'payload-mcp-api-keys', user: 7, enableAPIKey: false })
    expect((await call(disabled, 'list_teams', {})).status).toBe(401)
  })

  it('rejects a user that is not from the key collection', async () => {
    expect((await call(setup({ collection: 'users', id: 1 }), 'list_teams', {})).status).toBe(401)
  })
})

describe('create_post', () => {
  it('creates a draft as the key user, flagged for MCP, and ignores no status override', async () => {
    const payload = setup()
    const response = await call(payload, 'create_post', {
      title: 'Nieuw Bericht!',
      markdown: '# hoi',
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.result.isError).toBeFalsy()
    const args = payload.create.mock.calls[0][0]
    expect(args).toMatchObject({
      collection: 'posts',
      overrideAccess: false,
      context: { mcp: true },
      data: { status: 'draft', slug: 'nieuw-bericht' },
    })
    expect(args.user).toMatchObject({ id: 7, collection: 'users' })
    expect(body.result.content[0].text).toContain('/admin/collections/posts/')
  })
})

describe('update_post guard', () => {
  it('refuses markdown when the post has blocks, but still updates the title', async () => {
    const payload = setup()
    payload.db.posts.push({
      id: 5,
      title: 'a',
      content: { root: { children: [{ type: 'block' }] } },
    })
    const refused = await (await call(payload, 'update_post', { id: 5, markdown: 'x' })).json()
    expect(refused.result.isError).toBe(true)
    expect(refused.result.content[0].text).toContain('blokken')
    expect(payload.update).not.toHaveBeenCalled()

    const renamed = await (await call(payload, 'update_post', { id: 5, title: 'b' })).json()
    expect(renamed.result.isError).toBeFalsy()
    expect(payload.update.mock.calls[0][0].data).toEqual({ title: 'b' })
  })
})
