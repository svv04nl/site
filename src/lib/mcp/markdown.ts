import {
  convertLexicalToMarkdown,
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'
import type { RichTextField, SanitizedConfig } from 'payload'

type EditorConfig = ReturnType<typeof editorConfigFactory.fromField>

// The sanitized config is built once per process, so the editor config can be too.
const cache = new Map<string, EditorConfig>()

/** The editor config of a collection's `content` field, so markdown uses the real node set. */
export function contentEditorConfig(config: SanitizedConfig, slug: 'posts' | 'pages') {
  let editorConfig = cache.get(slug)
  if (!editorConfig) {
    const field = config.collections
      .find((c) => c.slug === slug)
      ?.fields.find((f) => 'name' in f && f.name === 'content') as RichTextField | undefined
    if (!field) {
      throw new Error(`${slug}.content not found`)
    }
    editorConfig = editorConfigFactory.fromField({ field })
    cache.set(slug, editorConfig)
  }
  return editorConfig
}

export const toMarkdown = (state: unknown, editorConfig: EditorConfig) =>
  state
    ? convertLexicalToMarkdown({
        data: state as Parameters<typeof convertLexicalToMarkdown>[0]['data'],
        editorConfig,
      })
    : ''

export const fromMarkdown = (markdown: string, editorConfig: EditorConfig) =>
  convertMarkdownToLexical({ editorConfig, markdown })
