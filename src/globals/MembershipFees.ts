import type { GlobalConfig } from 'payload'

export const MEMBERSHIP_TARGETS = [
  { label: 'Jeugd', value: 'jeugd' },
  { label: 'Senioren', value: 'senioren' },
  { label: 'Niet-spelend of donateur', value: 'overig' },
] as const

export type MembershipTarget = (typeof MEMBERSHIP_TARGETS)[number]['value']

/** The membership fees, shown by the lidmaatschap block (and read by the assistant and the app). */
export const MembershipFees: GlobalConfig = {
  slug: 'membership-fees',
  label: 'Contributie',
  access: {
    read: () => true,
    update: ({ req: { user } }) => Boolean(user),
  },
  admin: {
    description:
      'De tarieven op de pagina Lidmaatschap. Pas ze hier aan als de contributie verandert, de pagina zelf hoeft dan niet aangepast te worden.',
  },
  fields: [
    {
      name: 'season',
      type: 'text',
      label: 'Seizoen',
      admin: { description: 'Bijvoorbeeld "2025-2026". Staat boven de tarieven.' },
    },
    {
      name: 'rows',
      type: 'array',
      label: 'Tarieven',
      labels: { singular: 'Tarief', plural: 'Tarieven' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'category', type: 'text', label: 'Categorie', required: true },
            {
              name: 'target',
              type: 'select',
              label: 'Voor wie',
              required: true,
              defaultValue: 'jeugd',
              options: [...MEMBERSHIP_TARGETS],
              admin: { description: 'Bij welke keuze op de pagina dit tarief staat.' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'perKwartaal',
              type: 'text',
              label: 'Per kwartaal',
              admin: { description: 'Bijvoorbeeld "€37,45".' },
            },
            {
              name: 'perSeizoen',
              type: 'text',
              label: 'Per seizoen',
              admin: { description: 'Bijvoorbeeld "€149,80" of "Echtpaar: €37,50".' },
            },
          ],
        },
      ],
    },
    {
      name: 'note',
      type: 'text',
      label: 'Opmerking onder de tarieven',
      defaultValue: 'De contributie wordt per kwartaal automatisch geïncasseerd.',
    },
  ],
}
