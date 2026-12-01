import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only, after 20261130_190000_jongste_jeugd_page (feedback of the communicatiegroep):
 * - the core values (the quote block) leave the page;
 * - "Helpen als ouder" and "Vragen?" become one info cards block: two cards side by side, each
 *   with a short text and its contact card.
 * Only touches the page when it still has that heading, so it is safe to run on any database.
 */

type Node = Record<string, any>

const rowId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24)

const textOf = (node: Node): string =>
  (node.children ?? []).map((c: Node) => (typeof c.text === 'string' ? c.text : textOf(c))).join('')

const contactIdOf = (node: Node | undefined): number | null => {
  const ref = node?.fields?.contacts?.[0]
  const id = ref && typeof ref === 'object' ? ref.id : ref
  return id === undefined || id === null || id === '' ? null : Number(id)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const { rows } = await db.execute(
    sql`SELECT "id", "content" FROM "pages" WHERE "slug" = 'jongste-jeugd' ORDER BY "id" LIMIT 1;`,
  )
  const page = rows[0] as { id: number; content: Node | null } | undefined
  const children: Node[] | undefined = page?.content?.root?.children
  if (!page || !Array.isArray(children)) {
    return
  }
  const start = children.findIndex(
    (n) => n.type === 'heading' && textOf(n).trim() === 'Helpen als ouder',
  )
  if (start === -1) {
    return
  }

  const tail = children.slice(start)
  const contactBlocks = tail.filter((n) => n.type === 'block' && n.fields?.blockType === 'contactBlock')
  const helpContact = contactIdOf(contactBlocks[0])
  const questionContact = contactIdOf(contactBlocks[1])

  const kept = children
    .slice(0, start)
    .filter((n) => !(n.type === 'block' && n.fields?.blockType === 'quoteBlock'))

  kept.push({
    type: 'block',
    format: '',
    version: 2,
    fields: {
      id: rowId(),
      blockName: '',
      blockType: 'infoCardsBlock',
      cards: [
        {
          id: rowId(),
          title: 'Helpen als ouder',
          text: 'Help mee bij de begeleiding of draai een orde- of kantinedienst. Wil je training geven, ook aan oudere teams? Neem contact op met voetbaltechnische zaken.',
          contact: helpContact,
        },
        {
          id: rowId(),
          title: 'Vragen?',
          text: 'Iedereen is welkom, ook als je kind nog nooit heeft gevoetbald. Met vragen kun je terecht bij de jeugdcoördinator.',
          contact: questionContact,
        },
      ],
    },
  })

  const content = JSON.stringify({ ...page.content, root: { ...page.content!.root, children: kept } })
  await db.execute(sql`
    UPDATE "pages" SET "content" = ${content}::jsonb, "updated_at" = now() WHERE "id" = ${page.id};`)
}

// The earlier migration's down puts the old page back; nothing to undo here on its own.
export async function down(): Promise<void> {}
