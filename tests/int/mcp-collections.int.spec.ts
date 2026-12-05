// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createFakePayload } from '../helpers/fake-payload'

vi.mock('@/lib/mcp/markdown', () => ({
  contentEditorConfig: () => ({}),
  fromMarkdown: (md: string) => ({ root: { children: [], md } }),
  toMarkdown: () => 'tekst',
}))

const { registerCollectionTools } = await import('@/lib/mcp/collections')

const user = { id: 1, role: 'admin', collection: 'users' } as any

// Collects the handlers and runs input through the tool's own zod schema, like the SDK does.
function setup(seed: Record<string, any[]> = {}) {
  const payload = createFakePayload({
    contacts: [],
    sponsors: [],
    products: [],
    teams: [],
    audiences: [],
    ...seed,
  }) as any
  const tools = new Map<string, { schema: z.ZodObject<any>; handler: (a: any) => Promise<any> }>()
  const server = {
    registerTool: (name: string, def: any, handler: any) =>
      tools.set(name, { schema: z.object(def.inputSchema), handler }),
  }
  registerCollectionTools(server as any, { payload, config: {} as any, user, origin: 'http://x' })
  const call = async (name: string, args: Record<string, unknown>) => {
    const tool = tools.get(name)!
    const result = await tool.handler(tool.schema.parse(args))
    return { ...result, data: result.isError ? null : JSON.parse(result.content[0].text) }
  }
  return { payload, call }
}

describe('writes', () => {
  it('pass the user, overrideAccess false and the mcp flag', async () => {
    const { payload, call } = setup({ teams: [{ id: 3 }], sponsors: [{ id: 4 }] })
    await call('create_sponsor', { name: 'Bakker' })
    await call('update_team', { id: 3, photo: 9 })
    for (const mock of [payload.create, payload.update]) {
      const args = mock.mock.calls[0][0]
      expect(args).toMatchObject({ overrideAccess: false, context: { mcp: true }, user })
    }
  })

  it('send only the given fields', async () => {
    const { payload, call } = setup({ contacts: [{ id: 2, name: 'a', phone: '06' }] })
    const result = await call('update_contact', { id: 2, email: 'x@svv04.nl' })
    expect(payload.update.mock.calls[0][0].data).toEqual({ email: 'x@svv04.nl' })
    expect(result.data.adminUrl).toBe('http://x/admin/collections/contacts/2')
  })

  it('wrap product images as rows', async () => {
    const { payload, call } = setup()
    await call('create_product', { name: 'Sjaal', price: 12.5, images: [5, 6] })
    expect(payload.create.mock.calls[0][0].data).toEqual({
      name: 'Sjaal',
      price: 12.5,
      images: [{ image: 5 }, { image: 6 }],
    })
  })
})

describe('reads', () => {
  it('act as the user', async () => {
    const { payload, call } = setup({ sponsors: [{ id: 1, name: 'Bakker' }] })
    await call('search_sponsors', {})
    await call('get_sponsor', { id: 1 })
    expect(payload.find.mock.calls[0][0]).toMatchObject({ overrideAccess: false, user })
    expect(payload.findByID.mock.calls[0][0]).toMatchObject({ overrideAccess: false, user })
  })

  it('show audience layout with content markdown', async () => {
    const { call } = setup({
      audiences: [
        {
          id: 1,
          name: 'Sponsors',
          slug: 'sponsoring',
          layout: [
            {
              blockType: 'content',
              background: 'dark',
              content: { root: { children: [{ type: 'block' }] } },
            },
            { blockType: 'themes' },
          ],
        },
      ],
    })
    const { data } = await call('get_audience', { id: 1 })
    expect(data.path).toBe('/sponsoring')
    expect(data.layout).toEqual([
      { type: 'content', background: 'dark', markdown: 'tekst', unsupported: ['blokken'] },
      { type: 'themes' },
    ])
  })
})

describe('update_team', () => {
  it('cannot set synced or technical fields', async () => {
    const { payload, call } = setup({ teams: [{ id: 3, teamcode: 1, name: 'JO11-1' }] })
    await call('update_team', { id: 3, teamcode: 99, name: 'x', slug: 'y', photo: 2 } as any)
    expect(payload.update.mock.calls[0][0].data).toEqual({ photo: 2 })
  })

  it('refuses markdown over a description with blocks', async () => {
    const { payload, call } = setup({
      teams: [{ id: 3, description: { root: { children: [{ type: 'upload' }] } } }],
    })
    const result = await call('update_team', { id: 3, markdown: 'nieuw' })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('afbeeldingen')
    expect(payload.update).not.toHaveBeenCalled()
  })
})
