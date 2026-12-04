import { isHuman } from '@/lib/turnstile'
import { mailSecretaris, parseRequestInput, signRequest } from '@/lib/whatsapp-request'

export async function POST(request: Request) {
  if (!(await isHuman(request))) {
    return Response.json({ error: 'Access denied' }, { status: 403 })
  }

  const body = await request.json().catch(() => ({}))

  // Honeypot: echte bezoekers laten dit verborgen veld leeg.
  if (body && typeof body === 'object' && 'website' in body && body.website) {
    return Response.json({ error: 'Access denied' }, { status: 403 })
  }

  const parsed = parseRequestInput(body)
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 })
  }

  const whatsappRequest = { ...parsed.data, at: Date.now() }
  const token = await signRequest(whatsappRequest)
  const approveUrl = new URL('/api/whatsapp-aanvraag/goedkeuren', request.url)
  approveUrl.searchParams.set('t', token)

  try {
    await mailSecretaris(whatsappRequest, approveUrl.toString())
  } catch (err) {
    console.error('WhatsApp-aanvraag: mail naar secretaris mislukt', err)
    return Response.json({ error: 'Versturen is niet gelukt.' }, { status: 502 })
  }

  return Response.json({ success: true })
}
