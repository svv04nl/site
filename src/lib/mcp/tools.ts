import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload, SanitizedConfig } from 'payload'
import { z } from 'zod'
import { POST_CATEGORIES } from '@/collections/post-categories'
import { resolvePagePath } from '@/lib/pages'
import type { Page, User } from '@/payload-types'
import { findUnsupportedContent } from './guard'
import { contentEditorConfig, fromMarkdown, toMarkdown } from './markdown'

// origin: the site's address, so admin links are clickable in the client.
type Ctx = { payload: Payload; config: SanitizedConfig; user: User; origin?: string }

const categories = z.array(z.enum(POST_CATEGORIES.map((c) => c.value) as [string, ...string[]]))
const limit = z.number().int().min(1).max(50).optional()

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

const refuseText = (what: string[], url: string) =>
  `Deze tekst bevat ${what.join(', ')} die niet in markdown kunnen; pas de tekst aan in de admin: ${url}`

export function registerTools(server: McpServer, { payload, config, user, origin = '' }: Ctx) {
  const adminUrl = (collection: string, id: number) =>
    `${origin}/admin/collections/${collection}/${id}`
  // Always acts as the key's user: access rules apply, and every write is flagged for the
  // Posts hook that keeps MCP posts in draft.
  const as = { user, overrideAccess: false } as const
  const write = { ...as, context: { mcp: true } } as const

  server.registerTool(
    'search_posts',
    {
      description:
        'Zoek nieuwsberichten op titel. Geeft id, titel, slug, status, publicatiedatum en samenvatting.',
      inputSchema: {
        query: z.string().optional(),
        status: z.enum(['draft', 'published']).optional(),
        limit,
      },
    },
    ({ query, status, limit }) =>
      run(async () => {
        const { docs } = await payload.find({
          collection: 'posts',
          where: {
            and: [
              ...(query ? [{ title: { contains: query } }] : []),
              ...(status ? [{ status: { equals: status } }] : []),
            ],
          },
          select: { title: true, slug: true, status: true, publishedAt: true, excerpt: true },
          sort: '-createdAt',
          limit: limit ?? 10,
          depth: 0,
          ...as,
        })
        return docs
      }),
  )

  server.registerTool(
    'get_post',
    {
      description: 'Haal een nieuwsbericht op, met de tekst als markdown en de link naar de admin.',
      inputSchema: { id: z.number() },
    },
    ({ id }) =>
      run(async () => {
        const post = await payload.findByID({ collection: 'posts', id, depth: 0, ...as })
        const { content } = post
        return {
          id: post.id,
          title: post.title,
          slug: post.slug,
          status: post.status,
          publishedAt: post.publishedAt,
          excerpt: post.excerpt,
          categories: post.categories,
          relatedTeams: post.relatedTeams,
          featuredImage: post.featuredImage,
          markdown: toMarkdown(content, contentEditorConfig(config, 'posts')),
          unsupported: findUnsupportedContent(content),
          adminUrl: adminUrl('posts', post.id),
        }
      }),
  )

  server.registerTool(
    'create_post',
    {
      description:
        'Maak een nieuwsbericht als concept (nooit direct gepubliceerd; een beheerder publiceert in de admin). De tekst is markdown.',
      inputSchema: {
        title: z.string(),
        markdown: z.string(),
        excerpt: z.string().optional(),
        categories: categories.optional(),
        relatedTeams: z.array(z.number()).optional(),
        featuredImage: z.number().optional(),
      },
    },
    ({ markdown, ...fields }) =>
      run(async () => {
        const post = await payload.create({
          collection: 'posts',
          data: {
            ...fields,
            // Same rule as the Posts hook, but the required-field check runs before that hook.
            slug: fields.title
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-'),
            status: 'draft',
            content: fromMarkdown(markdown, contentEditorConfig(config, 'posts')),
          } as never,
          depth: 0,
          ...write,
        })
        return { id: post.id, status: post.status, adminUrl: adminUrl('posts', post.id) }
      }),
  )

  server.registerTool(
    'update_post',
    {
      description:
        'Wijzig een nieuwsbericht; alleen de meegegeven velden veranderen en de status blijft zoals die is. Weigert een nieuwe tekst als het bericht blokken, afbeeldingen of interne links bevat.',
      inputSchema: {
        id: z.number(),
        title: z.string().optional(),
        markdown: z.string().optional(),
        excerpt: z.string().optional(),
        categories: categories.optional(),
        relatedTeams: z.array(z.number()).optional(),
        featuredImage: z.number().optional(),
      },
    },
    ({ id, markdown, ...fields }) =>
      run(async () => {
        const data: Record<string, unknown> = { ...fields }
        if (markdown !== undefined) {
          const current = await payload.findByID({
            collection: 'posts',
            id,
            depth: 0,
            select: { content: true },
            ...as,
          })
          const lost = findUnsupportedContent(current.content)
          if (lost.length) {
            throw new Error(refuseText(lost, adminUrl('posts', id)))
          }
          data.content = fromMarkdown(markdown, contentEditorConfig(config, 'posts'))
        }
        const post = await payload.update({
          collection: 'posts',
          id,
          data: data as never,
          depth: 0,
          ...write,
        })
        return { id: post.id, status: post.status, adminUrl: adminUrl('posts', post.id) }
      }),
  )

  server.registerTool(
    'search_pages',
    {
      description: "Zoek pagina's op titel. Geeft id, titel, sectie en adres op de site.",
      inputSchema: { query: z.string().optional(), limit },
    },
    ({ query, limit }) =>
      run(async () => {
        const { docs } = await payload.find({
          collection: 'pages',
          where: query ? { title: { contains: query } } : undefined,
          select: { title: true, section: true, slug: true, parent: true, audience: true },
          limit: limit ?? 10,
          depth: 0,
          ...as,
        })
        return Promise.all(
          docs.map(async (p) => ({
            id: p.id,
            title: p.title,
            section: p.section,
            path: await resolvePagePath(payload, p as Page),
          })),
        )
      }),
  )

  server.registerTool(
    'get_page',
    {
      description:
        'Haal een pagina op, met de tekst als markdown. "unsupported" noemt wat markdown niet kan tonen (blokken, afbeeldingen, interne links).',
      inputSchema: { id: z.number() },
    },
    ({ id }) =>
      run(async () => {
        const page = await payload.findByID({ collection: 'pages', id, depth: 0, ...as })
        const unsupported = findUnsupportedContent(page.content)
        return {
          id: page.id,
          title: page.title,
          path: await resolvePagePath(payload, page),
          markdown: toMarkdown(page.content, contentEditorConfig(config, 'pages')),
          unsupported,
          note: unsupported.length
            ? `De markdown toont niet alles: de pagina bevat ${unsupported.join(', ')}. Tekst vervangen kan alleen in de admin: ${adminUrl('pages', page.id)}`
            : undefined,
          adminUrl: adminUrl('pages', page.id),
        }
      }),
  )

  server.registerTool(
    'update_page',
    {
      description:
        'Wijzig titel en/of tekst (markdown) van een pagina. Alleen beheerders; de wijziging is direct live. Weigert een nieuwe tekst als de pagina blokken, afbeeldingen of interne links bevat.',
      inputSchema: {
        id: z.number(),
        title: z.string().optional(),
        markdown: z.string().optional(),
      },
    },
    ({ id, title, markdown }) =>
      run(async () => {
        const data: Record<string, unknown> = {}
        if (title !== undefined) {
          data.title = title
        }
        if (markdown !== undefined) {
          const current = await payload.findByID({
            collection: 'pages',
            id,
            depth: 0,
            select: { content: true },
            ...as,
          })
          const lost = findUnsupportedContent(current.content)
          if (lost.length) {
            throw new Error(refuseText(lost, adminUrl('pages', id)))
          }
          data.content = fromMarkdown(markdown, contentEditorConfig(config, 'pages'))
        }
        const page = await payload.update({
          collection: 'pages',
          id,
          data: data as never,
          depth: 0,
          ...write,
        })
        return { id: page.id, adminUrl: adminUrl('pages', page.id) }
      }),
  )

  server.registerTool(
    'list_teams',
    {
      description:
        'Lijst van alle teams (id, naam, slug), voor relatedTeams bij een nieuwsbericht.',
      inputSchema: {},
    },
    () =>
      run(async () => {
        const { docs } = await payload.find({
          collection: 'teams',
          select: { name: true, slug: true },
          limit: 200,
          pagination: false,
          depth: 0,
          ...as,
        })
        return docs
      }),
  )

  server.registerTool(
    'search_media',
    {
      description:
        'Zoek afbeeldingen op beschrijving of bestandsnaam (id, alt, filename, url), voor featuredImage.',
      inputSchema: { query: z.string() },
    },
    ({ query }) =>
      run(async () => {
        const { docs } = await payload.find({
          collection: 'media',
          where: { or: [{ alt: { contains: query } }, { filename: { contains: query } }] },
          select: { alt: true, filename: true, url: true },
          limit: 20,
          depth: 0,
          ...as,
        })
        return docs
      }),
  )
}
