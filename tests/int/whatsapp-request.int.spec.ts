// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

const sent: { to: string; subject: string; html: string }[] = []
vi.mock('resend', () => ({
  Resend: class {
    emails = {
      send: async (mail: { to: string; subject: string; html: string }) => {
        sent.push(mail)
        return { error: null }
      },
    }
  },
}))

const { signRequest, verifyRequest, parseRequestInput } = await import('@/lib/whatsapp-request')
const { POST: submit } = await import('@/app/(frontend)/api/whatsapp-aanvraag/route')
const approve = await import('@/app/(frontend)/api/whatsapp-aanvraag/goedkeuren/route')

const request = { name: 'Jan', email: 'jan@example.com', note: 'Ouder JO11-2', at: Date.now() }

afterEach(() => {
  sent.length = 0
  vi.unstubAllEnvs()
})

describe('whatsapp request token', () => {
  it('round-trips a signed request', async () => {
    expect(await verifyRequest(await signRequest(request))).toEqual(request)
  })

  it('rejects a tampered token', async () => {
    const [, sig] = (await signRequest(request)).split('.')
    const forged = Buffer.from(JSON.stringify({ ...request, email: 'x@evil.com' })).toString(
      'base64url',
    )
    expect(await verifyRequest(`${forged}.${sig}`)).toBeNull()
    expect(await verifyRequest('garbage')).toBeNull()
    expect(await verifyRequest(undefined)).toBeNull()
  })

  it('rejects a token older than 30 days', async () => {
    const token = await signRequest(request)
    expect(await verifyRequest(token, request.at + 31 * 24 * 60 * 60 * 1000)).toBeNull()
  })
})

describe('parseRequestInput', () => {
  it('requires all fields and a valid email', () => {
    expect(parseRequestInput({ name: 'Jan', email: 'jan@example.com', note: 'x' }).ok).toBe(true)
    expect(parseRequestInput({ name: 'Jan', email: 'jan@example.com' }).ok).toBe(false)
    expect(parseRequestInput({ name: 'Jan', email: 'geen-mail', note: 'x' }).ok).toBe(false)
  })
})

describe('request and approve flow', () => {
  it('mails the secretaris an approve link; GET only confirms, POST sends the invite', async () => {
    vi.stubEnv('WHATSAPP_INVITE_URL', 'https://chat.whatsapp.com/TEST')
    const res = await submit(
      new Request('https://svv04.nl/api/whatsapp-aanvraag', {
        method: 'POST',
        body: JSON.stringify({ name: 'Jan', email: 'jan@example.com', note: 'Ouder JO11-2' }),
      }),
    )
    expect(res.status).toBe(200)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe('secretaris@svv04.nl')
    expect(sent[0].html).not.toContain('chat.whatsapp.com')
    const link = sent[0].html.match(/href="([^"]+goedkeuren[^"]+)"/)![1].replace(/&amp;/g, '&')

    const get = await approve.GET(new Request(link))
    expect(await get.text()).toContain('jan@example.com')
    expect(sent).toHaveLength(1)

    const form = new FormData()
    form.set('t', new URL(link).searchParams.get('t')!)
    const post = await approve.POST(new Request(link, { method: 'POST', body: form }))
    expect(post.status).toBe(200)
    expect(sent[1].to).toBe('jan@example.com')
    expect(sent[1].html).toContain('https://chat.whatsapp.com/TEST')
  })

  it('drops honeypot submissions', async () => {
    const res = await submit(
      new Request('https://svv04.nl/api/whatsapp-aanvraag', {
        method: 'POST',
        body: JSON.stringify({ name: 'Bot', email: 'b@b.nl', note: 'x', website: 'spam' }),
      }),
    )
    expect(res.status).toBe(403)
    expect(sent).toHaveLength(0)
  })
})
