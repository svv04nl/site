import { escapeHtml, mailInvite, verifyRequest } from '@/lib/whatsapp-request'

// De link in de mail aan de secretaris. GET toont alleen de aanvraag met een knop; pas de POST
// verstuurt de uitnodiging. Mailscanners (Outlook Safe Links e.d.) openen links vooraf, dus een
// GET mag nooit iets versturen.

function page(body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>WhatsApp-aanvraag | SVV'04</title>
<style>body{font-family:Helvetica,Arial,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;color:#1a1a1a;line-height:1.5}
button{background:#c8102e;color:#fff;border:0;padding:.8rem 1.2rem;border-radius:6px;font-size:1rem;font-weight:bold;cursor:pointer}</style>
</head><body><h1>WhatsApp-community</h1>${body}</body></html>`,
    {
      status,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    },
  )
}

const invalid = () =>
  page('<p>Deze link klopt niet of is verlopen. Een link werkt 30 dagen.</p>', 400)

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('t')
  const r = await verifyRequest(token)
  if (!r || !token) {
    return invalid()
  }
  return page(`<p><strong>Naam:</strong> ${escapeHtml(r.name)}<br>
<strong>E-mail:</strong> ${escapeHtml(r.email)}<br>
<strong>Wie:</strong> ${escapeHtml(r.note).replace(/\n/g, '<br>')}</p>
<form method="post"><input type="hidden" name="t" value="${escapeHtml(token)}">
<button type="submit">Stuur de link naar ${escapeHtml(r.email)}</button></form>`)
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null)
  const r = await verifyRequest(form?.get('t'))
  if (!r) {
    return invalid()
  }

  const inviteUrl = process.env.WHATSAPP_INVITE_URL
  if (!inviteUrl) {
    console.error('WhatsApp-aanvraag: WHATSAPP_INVITE_URL ontbreekt')
    return page(
      '<p>De uitnodigingslink is niet ingesteld. Neem contact op met de websitebeheerder.</p>',
      500,
    )
  }

  try {
    await mailInvite(r, inviteUrl)
  } catch (err) {
    console.error('WhatsApp-aanvraag: uitnodiging versturen mislukt', err)
    return page('<p>Versturen is niet gelukt. Probeer het later opnieuw.</p>', 502)
  }

  return page(`<p>De link is verstuurd naar ${escapeHtml(r.email)}.</p>`)
}
