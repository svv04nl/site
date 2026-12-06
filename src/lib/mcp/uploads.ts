import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload, SanitizedConfig } from 'payload'
import { z } from 'zod'
import { safeEqual } from '@/lib/access-gate'
import type { User } from '@/payload-types'

// Same context as registerTools.
type Ctx = { payload: Payload; config: SanitizedConfig; user: User; origin?: string }

// ─── Upload token ────────────────────────────────────────────────────────────
// Claude cannot send file bytes, so it hands the user a short-lived link. The token carries
// everything (user, batch, expiry), nothing is stored.

export type UploadToken = { u: number; b: string; e: number; p?: string }

const TOKEN_TTL_MS = 60 * 60 * 1000
const encoder = new TextEncoder()

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(process.env.PAYLOAD_SECRET || 'svv04-mcp-upload'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`mcp-upload:${data}`))
  return Buffer.from(sig).toString('base64url')
}

export async function signUploadToken(
  userId: number,
  purpose?: string,
  now = Date.now(),
): Promise<{ token: string; batch: string; expiresAt: number }> {
  const batch = crypto.randomUUID()
  const expiresAt = now + TOKEN_TTL_MS
  const payload: UploadToken = {
    u: userId,
    b: batch,
    e: expiresAt,
    ...(purpose ? { p: purpose } : {}),
  }
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return { token: `${data}.${await hmac(data)}`, batch, expiresAt }
}

/** The token's content, or null when it is forged, malformed or expired. */
export async function verifyUploadToken(
  token: unknown,
  now = Date.now(),
): Promise<UploadToken | null> {
  if (typeof token !== 'string' || token.length > 2048) {
    return null
  }
  const [data, sig] = token.split('.')
  if (!data || !sig || !safeEqual(sig, await hmac(data))) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString()) as UploadToken
    return typeof parsed.u === 'number' && typeof parsed.b === 'string' && now < parsed.e
      ? parsed
      : null
  } catch {
    return null
  }
}

// ─── Image checks ────────────────────────────────────────────────────────────

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

const EXTENSIONS: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/gif': ['gif'],
  'image/avif': ['avif'],
}

/** A Dutch error with an HTTP status, or null when the file may be stored. */
export function checkImage(
  mimetype: string,
  size: number,
  filename: string,
): { status: 400 | 413 | 415; message: string } | null {
  const extensions = EXTENSIONS[mimetype]
  if (!extensions) {
    return { status: 415, message: 'Alleen JPEG, PNG, WebP, GIF en AVIF zijn toegestaan.' }
  }
  const extension = filename.split('.').pop()?.toLowerCase() ?? ''
  if (!extensions.includes(extension)) {
    return { status: 415, message: 'De bestandsnaam past niet bij het type afbeelding.' }
  }
  if (size === 0) {
    return { status: 400, message: 'Het bestand is leeg.' }
  }
  if (size > MAX_IMAGE_BYTES) {
    return { status: 413, message: 'De afbeelding is groter dan 10 MB.' }
  }
  return null
}

/** Keeps the name readable and safe as an R2 key. */
export const safeFilename = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^[-.]+/, '')
    .slice(-100) || 'afbeelding'

// Local dev has no `global_fetch_strictly_public`, so refuse local targets here too.
// shortcut: no DNS resolution, a public name that points to a private IP is left to the Worker flag.
export function checkImageUrl(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return 'Dit is geen geldige URL.'
  }
  if (url.protocol !== 'https:') {
    return 'Alleen https-adressen zijn toegestaan.'
  }
  const host = url.hostname.toLowerCase()
  const [a, b] = host.split('.').map(Number)
  const privateV4 =
    /^\d+\.\d+\.\d+\.\d+$/.test(host) &&
    (a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127))
  if (
    privateV4 ||
    host.startsWith('[') ||
    host === 'localhost' ||
    !host.includes('.') ||
    /\.(localhost|local|internal|lan|home)$/.test(host)
  ) {
    return 'Dit adres wijst naar een lokaal of intern netwerk en is niet toegestaan.'
  }
  return null
}

// Reads at most MAX_IMAGE_BYTES (+1 so too big is detectable) of the body.
async function readCapped(res: Response): Promise<Buffer> {
  const reader = res.body?.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (reader) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    total += value.length
    chunks.push(value)
    if (total > MAX_IMAGE_BYTES) {
      await reader.cancel()
      break
    }
  }
  return Buffer.concat(chunks)
}

/** Downloads an image from a public https URL; throws a Dutch message when it cannot. */
export async function fetchImage(rawUrl: string) {
  let url = rawUrl
  let res: Response | undefined
  // Redirects are followed by hand so every hop passes the same address check.
  for (let hop = 0; hop < 4; hop++) {
    const error = checkImageUrl(url)
    if (error) {
      throw new Error(error)
    }
    res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000) })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status >= 400 || !location) {
      break
    }
    url = new URL(location, url).toString()
    res = undefined
  }
  if (!res) {
    throw new Error('Te veel doorverwijzingen.')
  }
  if (!res.ok) {
    throw new Error(`De afbeelding kon niet worden opgehaald (status ${res.status}).`)
  }
  const mimetype = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  const extensions = EXTENSIONS[mimetype]
  if (!extensions) {
    throw new Error('Alleen JPEG, PNG, WebP, GIF en AVIF zijn toegestaan.')
  }
  if (Number(res.headers.get('content-length')) > MAX_IMAGE_BYTES) {
    throw new Error('De afbeelding is groter dan 10 MB.')
  }
  const data = await readCapped(res)
  if (data.length > MAX_IMAGE_BYTES) {
    throw new Error('De afbeelding is groter dan 10 MB.')
  }
  // Name from the URL path, with the extension that matches the real type.
  const base = safeFilename(
    decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '').replace(/\.[^.]*$/, ''),
  )
  return { data, mimetype, name: `${base}.${extensions[0]}` }
}

/** Stores an image as a media doc. Access rules apply to `user`. */
export function createImage(
  payload: Payload,
  user: User,
  file: { data: Buffer; mimetype: string; name: string },
  alt: string,
  batch?: string,
  context?: { mcp: true },
) {
  return payload.create({
    collection: 'media',
    data: { alt, ...(batch ? { mcpUploadBatch: batch } : {}) },
    file: { ...file, size: file.data.length },
    user,
    overrideAccess: false,
    depth: 0,
    ...(context ? { context } : {}),
  })
}

// ─── Tools ───────────────────────────────────────────────────────────────────

const ok = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
})
const fail = (message: string) => ({
  isError: true,
  content: [{ type: 'text' as const, text: message }],
})
const run = async (fn: () => Promise<unknown>) => {
  try {
    return ok(await fn())
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error))
  }
}

export function registerUploadTools(server: McpServer, { payload, user, origin = '' }: Ctx) {
  server.registerTool(
    'create_upload_link',
    {
      description:
        'Maak een uploadlink voor afbeeldingen (geldig 1 uur). Claude kan zelf geen bestanden versturen: geef de url aan de gebruiker, die hem in de browser opent en de afbeeldingen daar neerzet. Als de gebruiker zegt dat het klaar is, roep je list_uploads aan met de batch uit dit antwoord, en gebruik je het media-id (bijvoorbeeld als featuredImage bij update_post).',
      inputSchema: {
        purpose: z
          .string()
          .max(200)
          .optional()
          .describe(
            'Korte tekst die op de uploadpagina staat, bijvoorbeeld "Foto\'s voor het bericht over het toernooi".',
          ),
      },
    },
    ({ purpose }) =>
      run(async () => {
        const { token, batch, expiresAt } = await signUploadToken(user.id, purpose)
        return {
          url: `${origin}/upload/${token}`,
          expiresAt: new Date(expiresAt).toISOString(),
          batch,
        }
      }),
  )

  server.registerTool(
    'list_uploads',
    {
      description:
        'Toon de afbeeldingen die via een uploadlink zijn toegevoegd (batch uit create_upload_link). Geeft per afbeelding id, alt-tekst, bestandsnaam, url en tijdstip. Het id gebruik je om de afbeelding te koppelen.',
      inputSchema: { batch: z.string().min(1) },
    },
    ({ batch }) =>
      run(async () => {
        const { docs } = await payload.find({
          collection: 'media',
          where: { mcpUploadBatch: { equals: batch } },
          sort: 'createdAt',
          limit: 100,
          depth: 0,
          user,
          overrideAccess: false,
        })
        return docs.map(({ id, alt, filename, url, createdAt }) => ({
          id,
          alt,
          filename,
          url,
          createdAt,
        }))
      }),
  )

  server.registerTool(
    'upload_image_from_url',
    {
      description:
        'Haal een afbeelding op van een openbaar https-adres en voeg die toe aan de mediabibliotheek (JPEG, PNG, WebP, GIF of AVIF, max 10 MB). Geeft id, url en alt terug; gebruik het id om de afbeelding te koppelen. Heeft de gebruiker het bestand zelf, gebruik dan create_upload_link.',
      inputSchema: { url: z.string(), alt: z.string().min(1) },
    },
    ({ url, alt }) =>
      run(async () => {
        const file = await fetchImage(url)
        const media = await createImage(payload, user, file, alt, undefined, { mcp: true })
        return { id: media.id, url: media.url, alt: media.alt }
      }),
  )
}
