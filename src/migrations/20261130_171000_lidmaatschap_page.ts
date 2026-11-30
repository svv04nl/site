import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: /vereniging/lidmaatschap becomes one membershipBlock (design "I" of the
 * communicatiegroep, 30 November 2026), and the fees move to the global "Contributie".
 * - The old page text is kept in payload_kv (key below), so `down` can put it back. Not on a
 *   hidden page: the assistant would then still find the old text and fees.
 * - The fees come from the pricing table of the old page; without one, from the list the
 *   communicatiegroep supplied. The season is taken from the old text when it names one.
 * - The sign-up link is the first sign-up link of the old page; without one, the contact form of
 *   the ledenadministratie.
 * - Contacts: Anne de Jonge (coördinator jeugd) and Piet Withagen (ledenadministratie), when they
 *   exist.
 */

type Node = Record<string, any>

const BACKUP_KEY = 'backup:pages/lidmaatschap/content/20261130'

// Block and array row ids are 24-char hex strings, like the ones Payload generates.
const rowId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24)

const FALLBACK_FEES: { category: string; target: string; perKwartaal: string; perSeizoen: string }[] = [
  { category: 'O8 t/m O12', target: 'jeugd', perKwartaal: '€28,25', perSeizoen: '€113,00' },
  { category: 'O13 t/m O19', target: 'jeugd', perKwartaal: '€37,45', perSeizoen: '€149,80' },
  { category: 'Senioren veld of zaal', target: 'senioren', perKwartaal: '€48,30', perSeizoen: '€193,20' },
  { category: 'Senioren veld en zaal', target: 'senioren', perKwartaal: '€60,00', perSeizoen: '€240,00' },
  { category: 'Niet-spelend lid', target: 'overig', perKwartaal: '€18,25', perSeizoen: '€73,00' },
  { category: 'Donateur (per jaar)', target: 'overig', perKwartaal: '€30,00', perSeizoen: 'Echtpaar: €37,50' },
]

/** All nodes of a Lexical document, depth first. */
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

const textOf = (content: unknown) =>
  nodesOf(content)
    .map((n) => (n.type === 'text' && typeof n.text === 'string' ? n.text : ''))
    .join(' ')

const targetOf = (category: string) =>
  /senior|veld|zaal/i.test(category) && !/^o\s?\d/i.test(category)
    ? 'senioren'
    : /^o\s?\d|jeugd|mini|pupil/i.test(category)
      ? 'jeugd'
      : 'overig'

const SIGNUP = /aanmeld|inschrijf|lid-worden|lidworden|sportlink|knvb|forms?\./i

/** The first sign-up link of the old page: a button or a link in the text. */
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

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const { rows: pages } = await db.execute(
    sql`SELECT "id", "content" FROM "pages" WHERE "slug" = 'lidmaatschap' AND "section" = 'vereniging' LIMIT 1;`,
  )
  const page = pages[0] as { id: number; content: unknown } | undefined
  const old = page?.content ?? null

  // 1. Keep the old text, for `down`.
  if (page && old) {
    await db.execute(sql`DELETE FROM "payload_kv" WHERE "key" = ${BACKUP_KEY};`)
    await db.execute(sql`
      INSERT INTO "payload_kv" ("key", "data") VALUES (${BACKUP_KEY}, ${JSON.stringify(old)}::jsonb);`)
  }

  // 2. The fees.
  const { rows: existing } = await db.execute(sql`SELECT "id" FROM "membership_fees" LIMIT 1;`)
  if (existing.length === 0) {
    const table = nodesOf(old).find(
      (n) => n.type === 'block' && n.fields?.blockType === 'pricingTableBlock',
    )
    const fromPage = ((table?.fields?.rows ?? []) as Node[])
      .filter((r) => r.category)
      .map((r) => ({
        category: String(r.category),
        target: targetOf(String(r.category)),
        perKwartaal: r.perKwartaal ?? '',
        perSeizoen: r.perSeizoen ?? '',
      }))
    const fees = fromPage.length ? fromPage : FALLBACK_FEES
    const season = textOf(old).match(/seizoen\s+(\d{4}\s*[-/]\s*\d{2,4})/i)?.[1]?.replace(/\s/g, '') ?? null

    const { rows: created } = await db.execute(sql`
      INSERT INTO "membership_fees" ("season", "updated_at", "created_at")
      VALUES (${season}, now(), now()) RETURNING "id";`)
    const feesId = (created[0] as { id: number }).id
    for (const [i, fee] of fees.entries()) {
      await db.execute(sql`
        INSERT INTO "membership_fees_rows" ("_order", "_parent_id", "id", "category", "target", "per_kwartaal", "per_seizoen")
        VALUES (${i + 1}, ${feesId}, ${rowId()}, ${fee.category}, ${fee.target}::"enum_membership_fees_rows_target", ${fee.perKwartaal}, ${fee.perSeizoen});`)
    }
    payload.logger.info(
      `Contributie: ${fees.length} tarieven uit ${fromPage.length ? 'de oude pagina' : 'de vaste lijst'}, seizoen ${season ?? '(geen)'}.`,
    )
  }

  // 3. The contacts and links.
  const contact = async (name: string) => {
    const { rows } = await db.execute(sql`
      SELECT c."id", r."slug", r."title" FROM "contacts" c
      LEFT JOIN "contacts_roles" r ON r."_parent_id" = c."id"
      WHERE c."name" ILIKE ${name} ORDER BY r."_order" LIMIT 1;`)
    const row = rows[0] as { id: number; slug: string | null; title: string | null } | undefined
    return row ? { id: row.id, role: row.slug || row.title || null } : null
  }
  const anne = await contact('Anne de Jonge')
  const piet = await contact('Piet Withagen')
  const formFor = (c: { role: string | null } | null) =>
    c?.role ? `/contact?afdeling=${encodeURIComponent(c.role)}` : '/contact'

  const signupUrl = signupUrlOf(old) ?? formFor(piet)
  payload.logger.info(`Lidmaatschap: aanmeldlink ${signupUrl}.`)

  const steps = (texts: string[]) => texts.map((text) => ({ id: rowId(), text }))

  const block = {
    type: 'block',
    format: '',
    version: 2,
    fields: {
      id: rowId(),
      blockName: '',
      blockType: 'membershipBlock',
      intro: {
        title: "Lid worden van *SVV'04*",
        text: 'Lid worden kan het hele jaar door, van de allerjongste jeugd tot senioren. Voordat je je aanmeldt, mag je eerst een paar keer gratis meetrainen.',
        signupLabel: 'Direct aanmelden',
        signupUrl,
        trialLabel: 'Eerst proeftrainen',
        trialUrl: anne ? formFor(anne) : null,
      },
      choiceTitle: 'Voor wie is het lidmaatschap?',
      groups: [
        {
          id: rowId(),
          target: 'jeugd',
          label: 'Voor mijn kind',
          sub: 'Jeugd vanaf 4 jaar',
          info: 'Kinderen kunnen al vanaf 4 jaar meetrainen bij de jongste jeugd. Een ouder of verzorger vraagt het lidmaatschap aan en betaalt de contributie.',
          steps: steps([
            'Je kind traint eerst een paar keer gratis mee.',
            'Een ouder of verzorger meldt het kind aan.',
            'Je geeft aan welke vrijwilligerstaak je als ouder wilt doen.',
          ]),
          ctaLabel: 'Kind aanmelden',
          ctaUrl: signupUrl,
          contact: anne?.id ?? null,
        },
        {
          id: rowId(),
          target: 'senioren',
          label: 'Voor mezelf',
          sub: 'Senioren, veld en zaal',
          info: 'Speel je zowel op het veld als in de zaal, dan geldt het tarief veld en zaal.',
          steps: steps([
            'Je traint eerst een paar keer gratis mee.',
            'Je meldt je aan via de KNVB.',
            'Je geeft aan welke vrijwilligerstaak je wilt doen.',
          ]),
          ctaLabel: 'Direct aanmelden',
          ctaUrl: signupUrl,
          contact: piet?.id ?? null,
        },
        {
          id: rowId(),
          target: 'overig',
          label: 'Als supporter',
          sub: 'Niet-spelend lid of donateur',
          info: 'Als niet-spelend lid of donateur steun je de club zonder zelf te voetballen.',
          steps: steps([
            'Je kiest voor niet-spelend lid of donateur.',
            'Je meldt je aan of neemt contact op met de ledenadministratie.',
          ]),
          ctaLabel: 'Aanmelden',
          ctaUrl: signupUrl,
          contact: piet?.id ?? null,
        },
      ],
      volunteer: {
        title: 'Vrijwilligerswerk',
        text: "SVV'04 draait op vrijwilligers. Als lid doe je iets terug, bijvoorbeeld met kantinedienst, scheidsrechter zijn of een taak in een commissie.",
        linkLabel: 'Bekijk de mogelijkheden',
        url: '/vrijwilligers/vrijwilligerswerk',
      },
      cancel: {
        title: 'Opzeggen',
        text: 'Kan aan het einde van het seizoen. Stuur je opzegging schriftelijk vóór 1 juni, met je naam en teamnaam. Bij verhuizen, langdurige blessure of ziekte kan het eerder.',
        contact: piet?.id ?? null,
      },
    },
  }

  const content = JSON.stringify({
    root: { type: 'root', children: [block], direction: 'ltr', format: '', indent: 0, version: 1 },
  })

  if (page) {
    await db.execute(sql`
      UPDATE "pages" SET "content" = ${content}::jsonb, "updated_at" = now() WHERE "id" = ${page.id};`)
  } else {
    await db.execute(sql`
      INSERT INTO "pages" ("title", "section", "slug", "content", "hide_from_nav", "updated_at", "created_at")
      VALUES ('Lidmaatschap', 'vereniging', 'lidmaatschap', ${content}::jsonb, false, now(), now());`)
  }
}

// Puts the old text back. The fees stay in the global.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "pages" SET "content" = kv."data", "updated_at" = now()
    FROM "payload_kv" kv
    WHERE "pages"."slug" = 'lidmaatschap' AND "pages"."section" = 'vereniging' AND kv."key" = ${BACKUP_KEY};`)
  await db.execute(sql`DELETE FROM "payload_kv" WHERE "key" = ${BACKUP_KEY};`)
}
