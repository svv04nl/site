// Lexical content that markdown cannot hold. Replacing such content with markdown would
// silently delete it, so callers refuse to do that.
type LexicalNode = {
  type?: string
  fields?: { linkType?: string }
  children?: LexicalNode[]
}

/** What markdown would lose, in Dutch; empty means it is safe to replace the content. */
export function findUnsupportedContent(state: unknown): string[] {
  const found = new Set<string>()
  const walk = (node: LexicalNode | undefined) => {
    if (!node || typeof node !== 'object') {
      return
    }
    if (node.type === 'block' || node.type === 'inlineBlock') {
      found.add('blokken')
    } else if (node.type === 'upload') {
      found.add('afbeeldingen')
    } else if (node.type === 'relationship') {
      found.add('gekoppelde documenten')
    } else if (
      (node.type === 'link' || node.type === 'autolink') &&
      node.fields?.linkType === 'internal'
    ) {
      found.add('interne links')
    }
    node.children?.forEach(walk)
  }
  walk((state as { root?: LexicalNode } | null)?.root)
  return [...found]
}
