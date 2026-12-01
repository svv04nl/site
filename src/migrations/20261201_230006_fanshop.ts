import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: Clubkleding and Clubartikelen are separate pages again (feedback of the
 * communicatiegroep, 30 November 2026), and Clubartikelen is called Fanshop.
 * - The Clubartikelen page becomes "Fanshop" at /vereniging/fanshop (next.config.ts redirects the
 *   old addresses). It keeps the Stanno webshop and the articles; "Handig om te weten" and its
 *   cards go (that is clothing), and the contact block keeps only the sponsorgroep (Ron Bunskoek).
 * - The Clubkleding page, with its own text, is back in the menu.
 */

type Node = Record<string, any>

const textOf = (node: Node): string =>
  (node.children ?? []).map((c: Node) => (typeof c.text === 'string' ? c.text : textOf(c))).join('')

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const { rows } = await db.execute(sql`
    SELECT "id", "content" FROM "pages"
    WHERE "slug" IN ('clubartikelen', 'fanshop') AND "section" = 'vereniging'
    ORDER BY "id" LIMIT 1;`)
  const page = rows[0] as { id: number; content: Node | null } | undefined

  if (page) {
    const { rows: roleRows } = await db.execute(sql`
      SELECT r."_parent_id" AS "id" FROM "contacts_roles" r
      WHERE r."slug" = 'sponsorgroep' ORDER BY r."_order" LIMIT 1;`)
    const sponsorgroep = (roleRows[0] as { id: number } | undefined)?.id

    const children: Node[] = page.content?.root?.children ?? []
    const cut = children.findIndex(
      (n) => n.type === 'heading' && textOf(n).trim() === 'Handig om te weten',
    )
    const kept = (cut === -1 ? children : children.slice(0, cut)).filter(
      (n) => !(n.type === 'block' && n.fields?.blockType === 'optionCardsBlock'),
    )
    // The contact block stood after the cards: keep it, with only the sponsorgroep.
    const contactBlock = children.find(
      (n) => n.type === 'block' && n.fields?.blockType === 'contactBlock',
    )
    if (contactBlock && sponsorgroep) {
      const withoutContact = kept.filter((n) => n !== contactBlock)
      withoutContact.push({
        ...contactBlock,
        fields: { ...contactBlock.fields, contacts: [sponsorgroep] },
      })
      kept.splice(0, kept.length, ...withoutContact)
    }

    const content = JSON.stringify({
      ...(page.content ?? {}),
      root: { ...(page.content?.root ?? { type: 'root', direction: 'ltr', format: '', indent: 0, version: 1 }), children: kept },
    })
    await db.execute(sql`
      UPDATE "pages"
      SET "title" = 'Fanshop', "slug" = 'fanshop', "content" = ${content}::jsonb, "hide_from_nav" = false, "updated_at" = now()
      WHERE "id" = ${page.id};`)
  }

  await db.execute(sql`
    UPDATE "pages" SET "hide_from_nav" = false, "updated_at" = now()
    WHERE "slug" = 'clubkleding' AND "section" = 'vereniging';`)
}

// Only the name and address go back; the removed cards are not restored.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "pages" SET "title" = 'Clubartikelen', "slug" = 'clubartikelen'
    WHERE "slug" = 'fanshop' AND "section" = 'vereniging';
    UPDATE "pages" SET "hide_from_nav" = true WHERE "slug" = 'clubkleding' AND "section" = 'vereniging';`)
}
