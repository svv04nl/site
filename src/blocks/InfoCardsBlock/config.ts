import type { Block } from 'payload'

/** Two or three short cards side by side, each a title and a few lines. */
export const InfoCardsBlock: Block = {
  slug: 'infoCardsBlock',
  labels: {
    singular: 'Infokaarten',
    plural: 'Infokaarten',
  },
  fields: [
    {
      name: 'cards',
      type: 'array',
      label: 'Kaarten',
      labels: { singular: 'Kaart', plural: 'Kaarten' },
      minRows: 1,
      maxRows: 6,
      admin: { description: 'Drie naast elkaar op een computer, onder elkaar op een telefoon.' },
      fields: [
        { name: 'title', type: 'text', label: 'Titel', required: true },
        { name: 'text', type: 'textarea', label: 'Tekst', required: true },
      ],
    },
  ],
}
