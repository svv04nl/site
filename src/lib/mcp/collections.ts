import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CollectionSlug, Payload, SanitizedConfig } from 'payload'
import { z } from 'zod'
import type { User } from '@/payload-types'
import { findUnsupportedContent } from './guard'
import { contentEditorConfig, fromMarkdown, toMarkdown } from './markdown'

// Same shape as the Ctx of registerTools in tools.ts.
type Ctx = { payload: Payload; config: SanitizedConfig; user: User; origin?: string }

const limit = z.number().int().min(1).max(50).optional()
const media = z.number().optional()

const ok = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
})
const fail = (message: string) => ({
  isError: true,
  content: [{ type: 'text' as const, text: message }],
})

// Payload's own message (access denied, validation, not found) is the most useful thing to show.
const run = async (fn: () => Promise<unknown>) => {
  try {
    return ok(await fn())
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error))
  }
}

// Only what the caller gave, so an update never blanks the other fields.
const given = (fields: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined))

export function registerCollectionTools(
  server: McpServer,
  { payload, config, user, origin = '' }: Ctx,
) {
  const adminUrl = (collection: string, id: number) =>
    `${origin}/admin/collections/${collection}/${id}`
  const as = { user, overrideAccess: false } as const
  const write = { ...as, context: { mcp: true } } as const

  const search = (collection: CollectionSlug, where: object | undefined, max?: number) =>
    payload.find({
      collection,
      where: where as never,
      limit: max ?? 10,
      depth: 0,
      ...as,
    })
  const get = async (collection: CollectionSlug, id: number) => ({
    ...(await payload.findByID({ collection, id, depth: 0, ...as })),
    adminUrl: adminUrl(collection, id),
  })
  const created = async (collection: CollectionSlug, data: object) => {
    const doc = await payload.create({ collection, data: data as never, depth: 0, ...write })
    return { id: doc.id, adminUrl: adminUrl(collection, doc.id) }
  }
  const updated = async (collection: CollectionSlug, id: number, data: object) => {
    const doc = await payload.update({ collection, id, data: data as never, depth: 0, ...write })
    return { id: doc.id, adminUrl: adminUrl(collection, doc.id) }
  }

  // Markdown replaces the rich text, which would silently drop blocks, images and internal
  // links, so refuse when the current text holds any.
  const markdownData = async (collection: 'teams', id: number, field: string, markdown: string) => {
    const current = (await payload.findByID({
      collection,
      id,
      depth: 0,
      select: { [field]: true },
      ...as,
    })) as unknown as Record<string, unknown>
    const lost = findUnsupportedContent(current[field])
    if (lost.length) {
      throw new Error(
        `Deze tekst bevat ${lost.join(', ')} die niet in markdown kunnen; pas de tekst aan in de admin: ${adminUrl(collection, id)}`,
      )
    }
    return fromMarkdown(markdown, contentEditorConfig(config, collection, field))
  }

  // Contacts

  const roles = z.array(
    z.object({ title: z.string(), topic: z.string().optional(), slug: z.string().optional() }),
  )
  const contactFields = {
    name: z.string().optional(),
    roles: roles.optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    whatsapp: z.boolean().optional(),
    photo: media,
    group: z.string().optional(),
    order: z.number().optional(),
    showInContactForm: z.boolean().optional(),
    showOnContactPage: z.boolean().optional(),
  }

  server.registerTool(
    'search_contacts',
    {
      description:
        'Zoek contactpersonen op naam of functie. Geeft id, naam, functies, e-mail en telefoon.',
      inputSchema: { query: z.string().optional(), limit },
    },
    ({ query, limit }) =>
      run(async () => {
        const { docs } = await search(
          'contacts',
          query
            ? { or: [{ name: { contains: query } }, { 'roles.title': { contains: query } }] }
            : undefined,
          limit,
        )
        return docs.map((c: any) => ({
          id: c.id,
          name: c.name,
          roles: c.roles,
          email: c.email,
          phone: c.phone,
        }))
      }),
  )

  server.registerTool(
    'get_contact',
    {
      description: 'Haal een contactpersoon op met alle velden en de link naar de admin.',
      inputSchema: { id: z.number() },
    },
    ({ id }) => run(() => get('contacts', id)),
  )

  server.registerTool(
    'update_contact',
    {
      description:
        'Wijzig een contactpersoon; alleen de meegegeven velden veranderen. Alleen beheerders. "roles" vervangt alle functies. De slug van een functie wordt gebruikt in /contact?afdeling=<slug>-links (leeg = afgeleid van de titel); een andere slug breekt bestaande links.',
      inputSchema: { id: z.number(), ...contactFields },
    },
    ({ id, ...fields }) => run(() => updated('contacts', id, given(fields))),
  )

  // Sponsors

  const sponsorFields = {
    logo: media,
    url: z.string().optional(),
    websiteSponsor: z.boolean().optional(),
    tier: z.enum(['main', 'sub', 'youth', 'regular']).optional(),
  }

  server.registerTool(
    'search_sponsors',
    {
      description: 'Zoek sponsors op naam. Geeft id, naam, niveau, website en logo (media-id).',
      inputSchema: { query: z.string().optional(), limit },
    },
    ({ query, limit }) =>
      run(async () => {
        const { docs } = await search(
          'sponsors',
          query ? { name: { contains: query } } : undefined,
          limit,
        )
        return docs
      }),
  )

  server.registerTool(
    'get_sponsor',
    { description: 'Haal een sponsor op.', inputSchema: { id: z.number() } },
    ({ id }) => run(() => get('sponsors', id)),
  )

  server.registerTool(
    'create_sponsor',
    {
      description:
        'Maak een sponsor. Het logo is een media-id (zie search_media). Het logo komt pas in de ticker met websiteSponsor aan.',
      inputSchema: { name: z.string(), ...sponsorFields },
    },
    (fields) => run(() => created('sponsors', given(fields))),
  )

  server.registerTool(
    'update_sponsor',
    {
      description: 'Wijzig een sponsor; alleen de meegegeven velden veranderen.',
      inputSchema: { id: z.number(), name: z.string().optional(), ...sponsorFields },
    },
    ({ id, ...fields }) => run(() => updated('sponsors', id, given(fields))),
  )

  // Products

  const productFields = {
    price: z.number().min(0).optional(),
    summary: z.string().optional(),
    description: z.string().optional(),
    images: z.array(z.number()).optional(),
    sizes: z.string().optional(),
    inKantine: z.boolean().optional(),
    viaForm: z.boolean().optional(),
  }
  // The images field is an array of { image } rows.
  const productData = ({ images, ...fields }: Record<string, unknown>) =>
    given({ ...fields, images: (images as number[] | undefined)?.map((image) => ({ image })) })

  server.registerTool(
    'search_products',
    {
      description:
        'Zoek clubartikelen (fanshop) op naam. Geeft id, naam, adres, prijs en samenvatting.',
      inputSchema: { query: z.string().optional(), limit },
    },
    ({ query, limit }) =>
      run(async () => {
        const { docs } = await search(
          'products',
          query ? { name: { contains: query } } : undefined,
          limit,
        )
        return docs.map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: p.price,
          summary: p.summary,
        }))
      }),
  )

  server.registerTool(
    'get_product',
    { description: 'Haal een clubartikel op.', inputSchema: { id: z.number() } },
    ({ id }) => run(() => get('products', id)),
  )

  server.registerTool(
    'create_product',
    {
      description:
        'Maak een clubartikel. Prijs in euro (leeg = geen prijs), omschrijving is platte tekst, images zijn media-id\'s (de eerste staat op de kaart, zie search_media), sizes is "S, M, L".',
      inputSchema: { name: z.string(), slug: z.string().optional(), ...productFields },
    },
    (fields) => run(() => created('products', productData(fields))),
  )

  server.registerTool(
    'update_product',
    {
      description:
        'Wijzig een clubartikel; alleen de meegegeven velden veranderen. "images" vervangt alle foto\'s.',
      inputSchema: {
        id: z.number(),
        name: z.string().optional(),
        slug: z.string().optional(),
        ...productFields,
      },
    },
    ({ id, ...fields }) => run(() => updated('products', id, productData(fields))),
  )

  // Teams. Left out on purpose: name (Sportlink team names are matched on it by
  // sync-teamcodes), teamcode (synced from Sportlink), slug, type, category and order (they
  // drive URLs and navigation). Staff lives in team-staff, which the staff sync owns.

  server.registerTool(
    'get_team',
    {
      description:
        'Haal een team op: foto, sponsors, trainingen en de beschrijving als markdown. "unsupported" noemt wat markdown niet kan tonen.',
      inputSchema: { id: z.number() },
    },
    ({ id }) =>
      run(async () => {
        const { description, ...team } = (await get('teams', id)) as any
        return {
          ...team,
          markdown: toMarkdown(description, contentEditorConfig(config, 'teams', 'description')),
          unsupported: findUnsupportedContent(description),
        }
      }),
  )

  server.registerTool(
    'update_team',
    {
      description:
        'Wijzig foto (media-id), sponsors (sponsor-id\'s), trainingen en/of beschrijving (markdown) van een team. "trainings" vervangt alle trainingen. Naam, teamcode en andere velden uit Sportlink kunnen niet. Weigert een nieuwe beschrijving als die blokken, afbeeldingen of interne links bevat.',
      inputSchema: {
        id: z.number(),
        photo: media,
        sponsors: z.array(z.number()).optional(),
        markdown: z.string().optional(),
        trainings: z
          .array(
            z.object({
              day: z.enum(['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']),
              startTime: z.string(),
              endTime: z.string(),
              field: z.string().optional(),
              group: z.string().optional(),
            }),
          )
          .optional(),
      },
    },
    ({ id, markdown, photo, sponsors, trainings }) =>
      run(async () => {
        const data: Record<string, unknown> = given({ photo, sponsors, trainings })
        if (markdown !== undefined) {
          data.description = await markdownData('teams', id, 'description', markdown)
        }
        return updated('teams', id, data)
      }),
  )

  // Audiences (read-only)

  server.registerTool(
    'search_audiences',
    {
      description: 'Zoek doelgroeppagina\'s ("Voor jou") op naam. Geeft id, naam, adres en titel.',
      inputSchema: { query: z.string().optional(), limit },
    },
    ({ query, limit }) =>
      run(async () => {
        const { docs } = await search(
          'audiences',
          query ? { name: { contains: query } } : undefined,
          limit,
        )
        return docs.map((a: any) => ({
          id: a.id,
          name: a.name,
          path: `/${a.slug}`,
          heroTitle: a.heroTitle,
        }))
      }),
  )

  server.registerTool(
    'get_audience',
    {
      description:
        'Haal een doelgroeppagina op: naam, adres, titel en de indeling als lijst van onderdelen. Contentblokken komen als markdown, met in "unsupported" wat markdown niet kan tonen. Alleen lezen.',
      inputSchema: { id: z.number() },
    },
    ({ id }) =>
      run(async () => {
        const a: any = await payload.findByID({ collection: 'audiences', id, depth: 0, ...as })
        const editor = contentEditorConfig(config, 'audiences', 'layout.content')
        return {
          id: a.id,
          name: a.name,
          slug: a.slug,
          path: `/${a.slug}`,
          heroTitle: a.heroTitle,
          intro: a.intro,
          layout: (a.layout ?? []).map((block: any) =>
            block.blockType === 'content'
              ? {
                  type: 'content',
                  background: block.background,
                  markdown: toMarkdown(block.content, editor),
                  unsupported: findUnsupportedContent(block.content),
                }
              : { type: block.blockType },
          ),
          adminUrl: adminUrl('audiences', a.id),
        }
      }),
  )
}
