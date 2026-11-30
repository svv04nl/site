import type { Block } from 'payload'

/** One line of text with a button on the right, e.g. the WhatsApp group of the parents. */
export const LinkBarBlock: Block = {
  slug: 'linkBarBlock',
  labels: {
    singular: 'Balk met knop',
    plural: 'Balken met knop',
  },
  fields: [
    {
      name: 'icon',
      type: 'select',
      label: 'Icoon',
      defaultValue: 'chat',
      options: [
        { label: 'Chat (WhatsApp)', value: 'chat' },
        { label: 'Informatie', value: 'info' },
        { label: 'Geen', value: 'none' },
      ],
    },
    { name: 'text', type: 'textarea', label: 'Tekst', required: true },
    {
      type: 'row',
      fields: [
        { name: 'buttonLabel', type: 'text', label: 'Knop', required: true },
        { name: 'buttonUrl', type: 'text', label: 'Link van de knop', required: true },
      ],
    },
  ],
}
