import type { Block, Field } from 'payload'

const nodeFields: Field[] = [
  { name: 'title', type: 'text', label: 'Functie', required: true },
  {
    name: 'names',
    type: 'textarea',
    label: 'Namen',
    admin: { description: 'Eén naam per regel.' },
  },
]

export const OrgChartBlock: Block = {
  slug: 'orgChartBlock',
  labels: {
    singular: 'Organogram',
    plural: 'Organogrammen',
  },
  fields: [
    {
      name: 'top',
      type: 'group',
      label: 'Bovenaan',
      fields: nodeFields,
    },
    {
      name: 'middle',
      type: 'group',
      label: 'Onder de top (optioneel)',
      admin: {
        description: 'Bijv. het hoofd jeugdopleidingen, op de lijn tussen top en kolommen.',
      },
      fields: nodeFields.map((f) => ({ ...f, required: false }) as Field),
    },
    {
      name: 'columns',
      type: 'array',
      label: 'Kolommen',
      labels: { singular: 'Kolom', plural: 'Kolommen' },
      minRows: 1,
      maxRows: 3,
      fields: [
        {
          name: 'label',
          type: 'text',
          label: 'Label',
          admin: { description: 'Bijv. "Senioren".' },
        },
        {
          name: 'nodes',
          type: 'array',
          label: 'Functies',
          labels: { singular: 'Functie', plural: 'Functies' },
          minRows: 1,
          fields: nodeFields,
        },
      ],
    },
  ],
}
