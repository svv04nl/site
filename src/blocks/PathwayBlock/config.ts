import type { Block } from 'payload'

/**
 * Steps a player goes through (puppy's, JO-7 and JO-8, ...): clickable labels in a row, the
 * chosen one's text under them.
 */
export const PathwayBlock: Block = {
  slug: 'pathwayBlock',
  labels: {
    singular: 'Doorgroeilijn',
    plural: 'Doorgroeilijnen',
  },
  fields: [
    { name: 'title', type: 'text', label: 'Titel' },
    { name: 'intro', type: 'textarea', label: 'Inleiding' },
    {
      name: 'steps',
      type: 'array',
      label: 'Stappen',
      labels: { singular: 'Stap', plural: 'Stappen' },
      minRows: 2,
      maxRows: 8,
      fields: [
        {
          name: 'label',
          type: 'text',
          label: 'Naam',
          required: true,
          admin: { description: 'Bijvoorbeeld "JO-7 en JO-8".' },
        },
        { name: 'text', type: 'textarea', label: 'Wat ze hier leren', required: true },
      ],
    },
  ],
}
