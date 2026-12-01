import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: a shorter Clubartikelen page (feedback on 20261128_160000_clubartikelen_page).
 * - The long sections under the articles become three short cards (optionCardsBlock): passen en
 *   bedrukken bij Sluyters Sport, wedstrijdtenue, zelf kleding regelen. Same facts, fewer words.
 * - One contact block at the end with both contacts: Ron Bunskoek (sponsorgroep, orders) and
 *   Nico Hidding (materiaalbeheer), found through their roles.
 * - The featureCardBlock keeps whatever is in it now (an added photo stays), and the page holds
 *   exactly one productGridBlock.
 */

const STANNO_URL = 'https://clubs.stanno.com/nl/svv-04/clubcollectie'

type Node = Record<string, unknown>

// Block ids are 24-char hex strings, like the ones Payload generates.
const blockId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24)

const text = (value: string): Node => ({
  type: 'text',
  text: value,
  detail: 0,
  format: 0,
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
  fields: { id: blockId(), blockName: '', ...fields },
  format: '',
  version: 2,
})

/** The first block of this type in a Lexical document, as stored. */
function findBlock(content: unknown, blockType: string): Node | null {
  const root = (content as { root?: { children?: Node[] } } | null)?.root
  return (
    root?.children?.find(
      (node) => node.type === 'block' && (node.fields as Node | undefined)?.blockType === blockType,
    ) ?? null
  )
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const { rows } = await db.execute(
    sql`SELECT "id", "content" FROM "pages" WHERE "slug" = 'clubartikelen' AND "section" = 'vereniging' LIMIT 1;`,
  )
  const page = rows[0] as { id: number; content: unknown } | undefined
  if (!page) {
    return
  }

  const { rows: contactRows } = await db.execute(sql`
    SELECT DISTINCT ON (r."slug") r."slug", r."_parent_id" AS "id"
    FROM "contacts_roles" r
    WHERE r."slug" IN ('sponsorgroep', 'materiaalbeheer')
    ORDER BY r."slug", r."_order";`)
  const contactId = (slug: string) =>
    (contactRows as { slug: string; id: number }[]).find((r) => r.slug === slug)?.id
  const contacts = [contactId('sponsorgroep'), contactId('materiaalbeheer')].filter(
    (id): id is number => typeof id === 'number',
  )

  const feature =
    findBlock(page.content, 'featureCardBlock') ??
    block({
      blockType: 'featureCardBlock',
      eyebrow: 'Clubkleding',
      title: 'Bestellen via de webshop',
      text: "Stanno is het clubkledingmerk van SVV'04. We kozen voor Stanno vanwege de goede prijs-kwaliteitverhouding en de snelle, stabiele levering. Wil je je kleding laten bedrukken met een naam of logo? Dat kan, geef dit aan bij je bestelling.",
      image: null,
      buttonLabel: 'Naar de webshop',
      url: STANNO_URL,
    })

  const children: (Node | null)[] = [
    paragraph(
      "Clubkleding bestel je bij Stanno, het clubkledingmerk van SVV'04. Daarnaast verkoopt de club een aantal artikelen voor supporters.",
    ),
    feature,
    block({ blockType: 'productGridBlock', title: 'Te koop bij de club', showHowToOrder: true }),
    heading('Handig om te weten'),
    block({
      blockType: 'optionCardsBlock',
      variant: 'detailed',
      cards: [
        {
          id: blockId(),
          icon: 'shirt',
          title: 'Passen en bedrukken',
          description: 'Alle clubkleding kun je passen, kopen en laten bedrukken bij Sluyters Sport.',
          details: [{ id: blockId(), text: 'Friesestraat 5, Coevorden' }],
        },
        {
          id: blockId(),
          icon: 'trophy',
          title: 'Wedstrijdtenue',
          description:
            "Je tenue krijg je van de club. Sommige teams hebben ook trainingspakken, jassen of polo's.",
          details: [],
        },
        {
          id: blockId(),
          icon: 'ball',
          title: 'Zelf kleding regelen',
          description:
            'Overleg eerst met materiaalbeheer. De club koopt met korting in en houdt vaste kledinglijnen aan.',
          details: [],
        },
      ],
    }),
    contacts.length > 0
      ? block({ blockType: 'contactBlock', heading: 'Vragen of persoonlijk bestellen?', contacts })
      : null,
  ]

  const content = {
    root: {
      type: 'root',
      children: children.filter(Boolean),
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  }
  await db.execute(sql`
    UPDATE "pages" SET "content" = ${JSON.stringify(content)}::jsonb, "updated_at" = now()
    WHERE "id" = ${page.id};`)
}

// The longer text of 20261128_160000 is not restored.
export async function down(_: MigrateDownArgs): Promise<void> {
  // Nothing to undo.
}
