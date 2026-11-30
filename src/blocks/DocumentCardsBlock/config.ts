import type { Block } from 'payload'

// Kinds of document. Club documents and those about the game come first (red icon), then those per role.
export const DOCUMENT_KINDS = [
  { label: 'Statuten', value: 'statutes', group: 'club' },
  { label: 'Reglement', value: 'regulations', group: 'club' },
  { label: 'Gedragscode', value: 'conduct', group: 'club' },
  { label: 'Beleid', value: 'policy', group: 'club' },
  { label: 'Privacy', value: 'privacy', group: 'club' },
  { label: 'Document', value: 'document', group: 'club' },
  { label: 'Wedstrijdvorm', value: 'gameFormat', group: 'game' },
  { label: 'Spelregels', value: 'rules', group: 'game' },
  { label: 'Protocol', value: 'protocol', group: 'game' },
  { label: 'Meer informatie', value: 'info', group: 'game' },
  { label: 'Speler', value: 'player', group: 'role' },
  { label: 'Ouder of verzorger', value: 'parent', group: 'role' },
  { label: 'Trainer en coach', value: 'coach', group: 'role' },
  { label: 'Begeleider', value: 'supervisor', group: 'role' },
  { label: 'Spelbegeleider', value: 'referee', group: 'role' },
] as const

export type DocumentKind = (typeof DOCUMENT_KINDS)[number]['value']

export const DocumentCardsBlock: Block = {
  slug: 'documentCardsBlock',
  labels: {
    singular: 'Documentkaarten',
    plural: 'Documentkaarten',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Kop (optioneel)',
      admin: {
        description:
          'Bijv. "Onder 8 tot en met 10". Leeg als de pagina al een kop boven de kaarten heeft.',
      },
    },
    {
      name: 'format',
      type: 'text',
      label: 'Label naast de kop (optioneel)',
      admin: { description: 'Bijv. "6 tegen 6".' },
    },
    { name: 'intro', type: 'textarea', label: 'Korte intro (optioneel)' },
    {
      name: 'rows',
      type: 'array',
      label: 'Documenten',
      labels: { singular: 'Document', plural: 'Documenten' },
      minRows: 1,
      admin: {
        description:
          'Elk document wordt een kaart, twee naast elkaar. Clubdocumenten en die over de wedstrijd komen eerst, die per rol erna.',
      },
      fields: [
        { name: 'title', type: 'text', label: 'Titel', required: true },
        {
          name: 'kind',
          type: 'select',
          label: 'Soort',
          required: true,
          defaultValue: 'gameFormat',
          options: DOCUMENT_KINDS.map(({ label, value }) => ({ label, value })),
        },
        { name: 'file', type: 'upload', relationTo: 'media', label: 'Bestand' },
        {
          name: 'url',
          type: 'text',
          label: 'Link',
          admin: { description: 'Alleen als er geen bestand is, bijv. een pagina van de KNVB.' },
          validate: (value: unknown, { siblingData }: { siblingData: { file?: unknown } }) =>
            Boolean(value || siblingData?.file) || 'Kies een bestand of vul een link in.',
        },
        {
          name: 'fileType',
          type: 'select',
          label: 'Type',
          defaultValue: 'pdf',
          admin: { condition: (_, siblingData) => !siblingData?.file },
          options: [
            { label: 'PDF', value: 'pdf' },
            { label: 'Webpagina', value: 'page' },
          ],
        },
        {
          name: 'size',
          type: 'text',
          label: 'Grootte (optioneel)',
          admin: {
            description: 'Alleen bij grote bestanden, bijv. "13 MB".',
            condition: (_, siblingData) => !siblingData?.file,
          },
        },
      ],
    },
  ],
}
