import type { Block } from 'payload'

/** A photo with an "In het kort" panel next to it: short facts and one button. */
export const PhotoSummaryBlock: Block = {
  slug: 'photoSummaryBlock',
  labels: {
    singular: 'Foto met in het kort',
    plural: 'Foto met in het kort',
  },
  fields: [
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Foto',
      required: true,
    },
    { name: 'title', type: 'text', label: 'Titel', defaultValue: 'In het kort' },
    { name: 'text', type: 'textarea', label: 'Tekst' },
    {
      name: 'items',
      type: 'array',
      label: 'Feiten',
      labels: { singular: 'Feit', plural: 'Feiten' },
      maxRows: 6,
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              type: 'text',
              label: 'Label',
              required: true,
              admin: { description: 'Bijvoorbeeld "Leeftijd".' },
            },
            { name: 'value', type: 'text', label: 'Waarde', required: true },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'buttonLabel', type: 'text', label: 'Knop' },
        { name: 'buttonUrl', type: 'text', label: 'Link van de knop' },
      ],
    },
    {
      name: 'showBram',
      type: 'checkbox',
      label: 'Bram tonen',
      defaultValue: true,
    },
  ],
}
