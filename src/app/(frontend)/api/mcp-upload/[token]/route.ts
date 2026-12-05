import { getPayload } from 'payload'
import config from '@payload-config'
import { checkImage, createImage, safeFilename, verifyUploadToken } from '@/lib/mcp/uploads'
import type { User } from '@/payload-types'

// The signed token is the protection here (made by an MCP key holder, valid one hour), so this
// path is deliberately not in TURNSTILE_PROTECTED_PATHS.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = await verifyUploadToken((await params).token)
  if (!token) {
    return Response.json({ error: 'Deze uploadlink is ongeldig of verlopen.' }, { status: 401 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  const alt = String(form?.get('alt') ?? '').trim()
  if (!(file instanceof File) || !alt) {
    return Response.json({ error: 'Kies een afbeelding en vul een alt-tekst in.' }, { status: 400 })
  }
  const invalid = checkImage(file.type, file.size, file.name)
  if (invalid) {
    return Response.json({ error: invalid.message }, { status: invalid.status })
  }

  const payload = await getPayload({ config })
  try {
    const user = await payload.findByID({ collection: 'users', id: token.u, depth: 0 })
    const media = await createImage(
      payload,
      { ...user, collection: 'users' } as User,
      {
        data: Buffer.from(await file.arrayBuffer()),
        mimetype: file.type,
        name: safeFilename(file.name),
      },
      alt,
      token.b,
    )
    return Response.json({ id: media.id, url: media.url, alt: media.alt })
  } catch (err) {
    payload.logger.error({ err }, 'MCP-upload mislukt')
    return Response.json({ error: 'Uploaden is niet gelukt.' }, { status: 500 })
  }
}
