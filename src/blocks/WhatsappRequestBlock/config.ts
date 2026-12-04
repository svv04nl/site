import type { Block } from 'payload'

// The form itself: a request goes to secretaris@svv04.nl, who sends the invite link
// (WHATSAPP_INVITE_URL) with one click. See src/lib/whatsapp-request.ts.
export const WhatsappRequestBlock: Block = {
  slug: 'whatsappRequestBlock',
  labels: {
    singular: 'WhatsApp-aanvraagformulier',
    plural: 'WhatsApp-aanvraagformulieren',
  },
  fields: [],
}
