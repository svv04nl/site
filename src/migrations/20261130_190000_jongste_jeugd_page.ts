import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: /ouders/jongste-jeugd in design "F" of the communicatiegroep (30 November 2026):
 * a photo with "In het kort", three short cards, the WhatsApp group, the clickable steps from
 * puppy's to JO-12, the core values, helping as a parent and questions.
 * - The texts are the communicatiegroep's own, shortened.
 * - The photo is the first image of the old page; the sign-up link the first sign-up link of the
 *   old page (else the contact form of the jeugd coordinator).
 * - The old content is kept in payload_kv (key below), so `down` can put it back.
 * - Contacts: Anne de Jonge (coördinator jeugd) and Jeroen Klingenberg (voetbaltechnische
 *   zaken), when they exist.
 */

type Node = Record<string, any>

const BACKUP_KEY = 'backup:pages/jongste-jeugd/content/20261130'

const rowId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24)

function nodesOf(content: unknown): Node[] {
  const out: Node[] = []
  const stack: unknown[] = [content]
  while (stack.length) {
    const node = stack.pop() as Node | undefined
    if (!node || typeof node !== 'object') {
      continue
    }
    out.push(node)
    const children = node.root?.children ?? node.children
    if (Array.isArray(children)) {
      stack.push(...[...children].reverse())
    }
  }
  return out
}

const SIGNUP = /aanmeld|inschrijf|lid-worden|lidworden|sportlink|knvb|forms?\./i

function signupUrlOf(content: unknown): string | null {
  for (const node of nodesOf(content)) {
    const fields = node.fields ?? {}
    if (node.type === 'block' && fields.blockType === 'ctaBlock' && fields.buttonUrl) {
      if (SIGNUP.test(`${fields.buttonLabel ?? ''} ${fields.buttonUrl}`)) {
        return fields.buttonUrl
      }
    }
    if ((node.type === 'link' || node.type === 'autolink') && typeof fields.url === 'string') {
      const label = (node.children ?? []).map((c: Node) => c.text ?? '').join('')
      if (fields.url && SIGNUP.test(`${label} ${fields.url}`)) {
        return fields.url
      }
    }
  }
  return null
}

/** The id of the first image in the old content: an upload node or an image block. */
function photoOf(content: unknown): number | null {
  for (const node of nodesOf(content)) {
    if (node.type === 'upload' && node.relationTo === 'media') {
      const value = node.value
      const id = value && typeof value === 'object' ? value.id : value
      if (typeof id === 'number' || (typeof id === 'string' && /^\d+$/.test(id))) {
        return Number(id)
      }
    }
  }
  return null
}

const text = (value: string, format = 0): Node => ({
  type: 'text',
  text: value,
  detail: 0,
  format,
  mode: 'normal',
  style: '',
  version: 1,
})

const paragraph = (value: string): Node => ({
  type: 'paragraph',
  children: [text(value)],
  direction: 'ltr',
  format: '',
  indent: 0,
  textFormat: 0,
  textStyle: '',
  version: 1,
})

const heading = (value: string): Node => ({
  type: 'heading',
  tag: 'h2',
  children: [text(value)],
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
})

const block = (fields: Node): Node => ({
  type: 'block',
  fields: { id: rowId(), blockName: '', ...fields },
  format: '',
  version: 2,
})

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const { rows: pages } = await db.execute(
    sql`SELECT "id", "content" FROM "pages" WHERE "slug" = 'jongste-jeugd' ORDER BY "id" LIMIT 1;`,
  )
  const page = pages[0] as { id: number; content: unknown } | undefined
  if (!page) {
    payload.logger.warn('Jongste jeugd: geen pagina met slug jongste-jeugd, niets aangepast.')
    return
  }
  const old = page.content

  if (old) {
    await db.execute(sql`DELETE FROM "payload_kv" WHERE "key" = ${BACKUP_KEY};`)
    await db.execute(sql`
      INSERT INTO "payload_kv" ("key", "data") VALUES (${BACKUP_KEY}, ${JSON.stringify(old)}::jsonb);`)
  }

  const contact = async (name: string) => {
    const { rows } = await db.execute(sql`
      SELECT c."id", r."slug", r."title" FROM "contacts" c
      LEFT JOIN "contacts_roles" r ON r."_parent_id" = c."id"
      WHERE c."name" ILIKE ${name} ORDER BY r."_order" LIMIT 1;`)
    const row = rows[0] as { id: number; slug: string | null; title: string | null } | undefined
    return row ? { id: row.id, role: row.slug || row.title || null } : null
  }
  const anne = await contact('Anne de Jonge')
  const jeroen = await contact('Jeroen Klingenberg')

  const photo = photoOf(old)
  const signupUrl =
    signupUrlOf(old) ??
    (anne?.role ? `/contact?afdeling=${encodeURIComponent(anne.role)}` : '/contact')
  payload.logger.info(
    `Jongste jeugd: foto ${photo ?? '(geen)'}, aanmeldlink ${signupUrl}.`,
  )

  const children: (Node | null)[] = [
    block({
      blockType: 'photoSummaryBlock',
      image: photo,
      title: 'In het kort',
      text: "Bij SVV'04 kun je al voetballen vanaf je vierde. Bij de KNVB heet deze groep JO-6, bij ons de puppy's.",
      items: [
        { id: rowId(), label: 'Leeftijd', value: 'Vanaf 4 jaar' },
        { id: rowId(), label: 'Training', value: 'Om de week, zaterdag 9:00 tot 10:00' },
        { id: rowId(), label: 'Proberen', value: 'Twee keer gratis' },
        { id: rowId(), label: 'Kosten', value: 'Contributie vanaf 6 jaar of de JO-7' },
      ],
      buttonLabel: 'Kind aanmelden',
      buttonUrl: signupUrl,
      showBram: true,
    }),
    block({
      blockType: 'infoCardsBlock',
      cards: [
        {
          id: rowId(),
          title: 'De training',
          text: 'Met eenvoudige oefeningen, spelletjes en kleine partijvormen wennen de kinderen aan de bal. Plezier staat voorop.',
        },
        {
          id: rowId(),
          title: 'Twee keer gratis',
          text: 'Je kind mag twee keer vrijblijvend meetrainen. Daarna kies je: stoppen of lid worden. Ook als lid blijft je kind gewoon meedoen met het puppyvoetbal.',
        },
        {
          id: rowId(),
          title: 'Wat heb je nodig?',
          text: 'Sportieve kleding is genoeg om te beginnen. Voetbalschoenen, scheenbeschermers en een bidon water raden we aan.',
        },
      ],
    }),
    block({
      blockType: 'linkBarBlock',
      icon: 'chat',
      text: 'In de WhatsApp-groep meld je je kind aan voor de training en zie je of een training niet doorgaat.',
      buttonLabel: 'Naar de WhatsApp-groep',
      buttonUrl: '/info/whatsapp-community',
    }),
    heading("Van puppy's naar JO-12"),
    block({
      blockType: 'pathwayBlock',
      title: '',
      intro: 'De jeugdteams vormen samen een doorlopende lijn binnen de club. Klik op een team om te zien wat de kinderen daar leren.',
      steps: [
        { id: rowId(), label: "Puppy's", text: 'Maken op speelse wijze kennis met voetbal.' },
        { id: rowId(), label: 'JO-7 en JO-8', text: 'Ontdekken het plezier van samen spelen.' },
        { id: rowId(), label: 'JO-9 en JO-10', text: 'Ontwikkelen inzicht en zelfstandigheid.' },
        {
          id: rowId(),
          label: 'JO-11 en JO-12',
          text: 'Zetten belangrijke stappen richting het grotere veld.',
        },
      ],
    }),
    block({
      blockType: 'quoteBlock',
      text: 'Onze kernwaarden: *plezier*, *betrokkenheid* en *samen groeien*.',
    }),
    heading('Helpen als ouder'),
    paragraph(
      'Help mee bij de begeleiding of draai een orde- of kantinedienst. Geef het aan op het aanmeldformulier. Wil je training geven, ook aan oudere teams? Neem contact op met voetbaltechnische zaken.',
    ),
    jeroen ? block({ blockType: 'contactBlock', contacts: [jeroen.id] }) : null,
    heading('Vragen?'),
    paragraph(
      'Iedereen is welkom, ook als je kind nog nooit heeft gevoetbald. Neem gerust een vriendje of vriendinnetje mee.',
    ),
    anne ? block({ blockType: 'contactBlock', contacts: [anne.id] }) : null,
  ]

  const content = JSON.stringify({
    root: {
      type: 'root',
      children: children.filter(Boolean),
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  })
  await db.execute(sql`
    UPDATE "pages" SET "content" = ${content}::jsonb, "updated_at" = now() WHERE "id" = ${page.id};`)
}

// Puts the old content back.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "pages" SET "content" = kv."data", "updated_at" = now()
    FROM "payload_kv" kv
    WHERE "pages"."slug" = 'jongste-jeugd' AND kv."key" = ${BACKUP_KEY};`)
  await db.execute(sql`DELETE FROM "payload_kv" WHERE "key" = ${BACKUP_KEY};`)
}
