import { getPayload } from 'payload'
import config from '@payload-config'
import { SITE_URL } from '@/lib/app-api/config'
import { appRouteWithParams, notFound, slugParam, TTL } from '@/lib/app-api/http'
import { anchorsOf, lexicalToBlocks, markdownToBlocks } from '@/lib/app-api/richtext'
import { resolvePagePath } from '@/lib/pages'
import { cookiesMarkdown } from '@/content/cookies'
import { privacyMarkdown } from '@/content/privacy'
import { findMembershipFees, hasBlock } from '@/lib/membership'

export const dynamic = 'force-dynamic'

// The privacy and cookie statements are not CMS pages; they live in src/content as markdown.
const LEGAL = {
  privacy: { title: 'Privacyverklaring', markdown: privacyMarkdown },
  cookies: { title: 'Cookiebeleid', markdown: cookiesMarkdown },
} as const

export const GET = appRouteWithParams<{ slug: string }>(TTL.content, async (_request, { slug }) => {
  slugParam(slug, 'Deze pagina')

  if (slug === 'privacy' || slug === 'cookies') {
    const { title, markdown } = LEGAL[slug]
    const content = markdownToBlocks(markdown)
    return {
      slug,
      title,
      section: 'juridisch',
      anchors: anchorsOf(content),
      content,
      webUrl: `${SITE_URL}/${slug}`,
    }
  }

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    // Depth 2: images and links in the text, and the photo of a contact block.
    depth: 2,
    limit: 5,
  })
  // A slug can exist in more than one section; the Vereniging page wins.
  const page = docs.find((p) => p.section === 'vereniging') ?? docs[0]
  if (!page) {
    throw notFound('Deze pagina')
  }

  const webUrl = `${SITE_URL}${await resolvePagePath(payload, page)}`
  const membershipFees = hasBlock(page.content, 'membershipBlock')
    ? await findMembershipFees()
    : null
  const content = lexicalToBlocks(page.content, { webUrl, membershipFees })
  return {
    slug: page.slug,
    title: page.title,
    section: page.section,
    anchors: anchorsOf(content),
    content,
    updatedAt: page.updatedAt,
    webUrl,
  }
})
