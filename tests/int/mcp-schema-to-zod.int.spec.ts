import { readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'

// The plugin only exports its root, so reach the patched file by path
// (patches/@payloadcms__plugin-mcp@3.80.0.patch).
import { convertCollectionSchemaToZod } from '../../node_modules/@payloadcms/plugin-mcp/dist/utils/schemaConversion/convertCollectionSchemaToZod.js'

const file =
  '../../node_modules/@payloadcms/plugin-mcp/dist/utils/schemaConversion/convertCollectionSchemaToZod.js'

describe('MCP plugin schema conversion (patched, no eval)', () => {
  it('does not use eval, which Cloudflare Workers forbid', () => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8')
    expect(source).not.toMatch(/new Function\(|transpileModule/)
  })

  const post = convertCollectionSchemaToZod({
    type: 'object',
    additionalProperties: false,
    properties: {
      title: { type: 'string' },
      status: { type: ['string', 'null'], enum: ['draft', 'published'] },
      relatedTeams: { type: 'array', items: { type: 'number' } },
      content: {
        type: 'object',
        properties: {
          root: {
            type: 'object',
            properties: {
              children: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: true,
                  properties: { type: { type: 'string' }, version: { type: 'integer' } },
                  required: ['type', 'version'],
                },
              },
            },
          },
        },
      },
    },
    required: ['title'],
  })

  it('keeps fields of Lexical nodes that the schema does not list', () => {
    const node = { type: 'paragraph', version: 1, children: [{ type: 'text', text: 'Hoi' }] }
    const parsed = post.parse({ title: 'x', content: { root: { children: [node] } } })
    expect(parsed.content.root.children[0]).toEqual(node)
  })

  it('checks types, required fields and enums', () => {
    expect(post.safeParse({ title: 'x', status: null }).success).toBe(true)
    expect(post.safeParse({ title: 'x', status: 'live' }).success).toBe(false)
    expect(post.safeParse({ status: 'draft' }).success).toBe(false)
    expect(post.safeParse({ title: 'x', relatedTeams: ['a'] }).success).toBe(false)
    expect(post.safeParse({ title: 'x', unknown: 1 }).success).toBe(false)
  })
})
