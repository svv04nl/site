// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

// Importing the real config only builds it; nothing connects to a database.
vi.stubEnv('RESEND_API_KEY', 're_test')
vi.stubEnv('PAYLOAD_SECRET', 'test')
vi.stubEnv('DATABASE_URL', 'postgres://x:x@localhost:5432/x')

const { default: config } = await import('@payload-config')
const { contentEditorConfig, fromMarkdown, toMarkdown } = await import('@/lib/mcp/markdown')

describe('markdown <-> lexical with the real content field', () => {
  it('round-trips headings, lists, bold and links', async () => {
    const editorConfig = contentEditorConfig(await config, 'posts')
    const markdown =
      '## Titel\n\nEen **vette** tekst met een [link](https://svv04.nl).\n\n- een\n- twee'
    const state = fromMarkdown(markdown, editorConfig)
    expect(JSON.stringify(state)).toContain('"type":"heading"')
    expect(toMarkdown(state, editorConfig)).toBe(markdown)
  })
})
