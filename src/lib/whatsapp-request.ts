// Toegang tot de WhatsApp-community: de uitnodigingslink staat niet op de site. Een bezoeker
// vraagt toegang aan, de secretaris krijgt een mail met een ondertekende link en stuurt met één
// klik de uitnodiging. Alles zit in het token, dus er worden geen aanvragen opgeslagen.
import { Resend } from 'resend'
import { safeEqual } from '@/lib/access-gate'

export const SECRETARIS_EMAIL = 'secretaris@svv04.nl'
const FROM = "SVV'04 <noreply@svv04.nl>"
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export type WhatsappRequest = { name: string; email: string; note: string; at: number }

const encoder = new TextEncoder()

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(process.env.PAYLOAD_SECRET || 'svv04-whatsapp'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`whatsapp:${data}`))
  return Buffer.from(sig).toString('base64url')
}

export async function signRequest(request: WhatsappRequest): Promise<string> {
  const data = Buffer.from(JSON.stringify(request)).toString('base64url')
  return `${data}.${await hmac(data)}`
}

/** De aanvraag uit een token, of null als het token vervalst of ouder dan 30 dagen is. */
export async function verifyRequest(
  token: unknown,
  now = Date.now(),
): Promise<WhatsappRequest | null> {
  if (typeof token !== 'string' || token.length > 4096) {
    return null
  }
  const [data, sig] = token.split('.')
  if (!data || !sig || !safeEqual(sig, await hmac(data))) {
    return null
  }
  try {
    const request = JSON.parse(Buffer.from(data, 'base64url').toString()) as WhatsappRequest
    return now - request.at <= MAX_AGE_MS ? request : null
  } catch {
    return null
  }
}

type Parsed = { ok: true; data: Omit<WhatsappRequest, 'at'> } | { ok: false; error: string }

export function parseRequestInput(body: unknown): Parsed {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const name = typeof b.name === 'string' ? b.name.trim() : ''
  const email = typeof b.email === 'string' ? b.email.trim() : ''
  const note = typeof b.note === 'string' ? b.note.trim() : ''
  if (!name || !email || !note) {
    return { ok: false, error: 'Vul je naam, e-mailadres en wie je bent in.' }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Dit e-mailadres klopt niet.' }
  }
  if (name.length > 200 || email.length > 200 || note.length > 1000) {
    return { ok: false, error: 'Je bericht is te lang.' }
  }
  return { ok: true, data: { name, email, note } }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function send(to: string, subject: string, html: string, replyTo?: string) {
  const resend = new Resend(process.env.RESEND_API_KEY)
  // Resend geeft bij een API-fout { error } terug in plaats van te gooien.
  const { error } = await resend.emails.send({ from: FROM, to, subject, html, replyTo })
  if (error) {
    throw new Error(`${error.name}: ${error.message}`)
  }
}

const style = 'font-family:Helvetica,Arial,sans-serif;font-size:15px;color:#1a1a1a;line-height:1.5'
const button =
  'display:inline-block;background:#c8102e;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold'

export async function mailSecretaris(request: WhatsappRequest, approveUrl: string) {
  const name = escapeHtml(request.name)
  await send(
    SECRETARIS_EMAIL,
    `Aanvraag WhatsApp-community: ${request.name}`,
    `<div style="${style}">
      <p>Er is een aanvraag voor de WhatsApp-community binnengekomen.</p>
      <p><strong>Naam:</strong> ${name}<br>
      <strong>E-mail:</strong> ${escapeHtml(request.email)}<br>
      <strong>Wie:</strong> ${escapeHtml(request.note).replace(/\n/g, '<br>')}</p>
      <p><a href="${escapeHtml(approveUrl)}" style="${button}">Bekijk en stuur de link</a></p>
      <p style="color:#666;font-size:13px">Klopt de aanvraag niet? Dan hoef je niets te doen. De knop werkt 30 dagen.</p>
    </div>`,
    request.email,
  )
}

export async function mailInvite(request: WhatsappRequest, inviteUrl: string) {
  const url = escapeHtml(inviteUrl)
  await send(
    request.email,
    "Je link voor de WhatsApp-community van SVV'04",
    `<div style="${style}">
      <p>Hoi ${escapeHtml(request.name)},</p>
      <p>Je aanvraag is goedgekeurd. Met deze link word je lid van de WhatsApp-community van SVV'04:</p>
      <p><a href="${url}" style="${button}">Word lid van de community</a></p>
      <p>Deel de link alsjeblieft niet verder. Zo houden we de community vrij van spam.</p>
      <p>Groet,<br>Het secretariaat van SVV'04</p>
    </div>`,
    SECRETARIS_EMAIL,
  )
}
