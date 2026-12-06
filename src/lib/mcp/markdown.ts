import {
  convertLexicalToMarkdown,
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'
import type { RichTextField, SanitizedConfig } from 'payload'

type EditorConfig = ReturnType<typeof editorConfigFactory.fromField>

// The sanitized config is built once per process, so the editor config can be too.
const cache = new Map<string, EditorConfig>()

/**
 * The editor config of a richText field, so markdown uses the real node set. `fieldPath` is
 * dot-separated and may pass through blocks or groups (e.g. `layout.content`).
 */
export function contentEditorConfig(config: SanitizedConfig, slug: string, fieldPath = 'content') {
  const key = `${slug}.${fieldPath}`
  let editorConfig = cache.get(key)
  if (!editorConfig) {
    let fields: any[] | undefined = config.collections.find((c) => c.slug === slug)?.fields
    let field: any
    for (const name of fieldPath.split('.')) {
      field = fields?.find((f) => 'name' in f && f.name === name)
      fields = field?.blocks?.flatMap((b: { fields: any[] }) => b.fields) ?? field?.fields
    }
    if (!field) {
      throw new Error(`${key} not found`)
    }
    editorConfig = editorConfigFactory.fromField({ field: field as RichTextField })
    cache.set(key, editorConfig)
  }
  return editorConfig
}

// Lexical writes "Block Field" for every block (BlocksNode.getTextContent); say what it is instead.
export const toMarkdown = (state: unknown, editorConfig: EditorConfig) =>
  state
    ? convertLexicalToMarkdown({
        data: state as Parameters<typeof convertLexicalToMarkdown>[0]['data'],
        editorConfig,
      }).replaceAll('Block Field', '[blok, alleen in de admin te bewerken]')
    : ''

export const fromMarkdown = (markdown: string, editorConfig: EditorConfig) =>
  convertMarkdownToLexical({ editorConfig, markdown })
