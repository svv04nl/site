// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findUnsupportedContent } from '@/lib/mcp/guard'

const root = (...children: unknown[]) => ({ root: { type: 'root', children } })
const para = (...children: unknown[]) => ({ type: 'paragraph', children })

describe('findUnsupportedContent', () => {
  it('accepts plain text and external links', () => {
    const state = root(
      para(
        { type: 'text', text: 'hoi' },
        { type: 'link', fields: { linkType: 'custom' }, children: [] },
      ),
    )
    expect(findUnsupportedContent(state)).toEqual([])
    expect(findUnsupportedContent(null)).toEqual([])
  })

  it('finds blocks, uploads, relationships and internal links, also when nested', () => {
    const state = root(
      { type: 'block', fields: {} },
      { type: 'upload' },
      { type: 'relationship' },
      {
        type: 'list',
        children: [
          {
            type: 'listitem',
            children: [para({ type: 'autolink', fields: { linkType: 'internal' } })],
          },
        ],
      },
      para({ type: 'inlineBlock' }),
    )
    expect(findUnsupportedContent(state).sort()).toEqual(
      ['afbeeldingen', 'blokken', 'gekoppelde documenten', 'interne links'].sort(),
    )
  })
})
