import type { Block } from 'payload'
/**
 * The lidmaatschap page: an intro with Bram, a choice "voor wie" with the steps, the fees and a
 * contact per group, and volunteering next to cancelling. The fees live in the block itself, so
 * whatever reads the page (site, assistant, app) has them without a separate lookup.
 */
export const MembershipBlock: Block = {
  slug: 'membershipBlock',
  labels: {
    singular: 'Lidmaatschap',
    plural: 'Lidmaatschap',
  },
  fields: [
    {
      name: 'intro',
      type: 'group',
      label: 'Intro met Bram',
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Titel',
          defaultValue: "Lid worden van *SVV'04*",
          admin: { description: 'Zet woorden tussen *sterretjes* voor de rode kleur.' },
        },
        { name: 'text', type: 'textarea', label: 'Tekst' },
        {
          type: 'row',
          fields: [
            { name: 'signupLabel', type: 'text', label: 'Knop', defaultValue: 'Direct aanmelden' },
            { name: 'signupUrl', type: 'text', label: 'Link van de knop' },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'trialLabel',
              type: 'text',
              label: 'Tweede knop',
              defaultValue: 'Eerst proeftrainen',
            },
            {
              name: 'trialUrl',
              type: 'text',
              label: 'Link van de tweede knop',
              admin: { description: 'Leeg = geen tweede knop.' },
            },
          ],
        },
      ],
    },
    {
      name: 'choiceTitle',
      type: 'text',
      label: 'Titel boven de keuze',
      defaultValue: 'Voor wie is het lidmaatschap?',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'season',
          type: 'text',
          label: 'Seizoen van de tarieven',
          admin: { description: 'Bijvoorbeeld "2025-2026". Staat boven de keuze.' },
        },
        {
          name: 'feesNote',
          type: 'text',
          label: 'Opmerking onder de tarieven',
          defaultValue: 'De contributie wordt per kwartaal automatisch geïncasseerd.',
        },
      ],
    },
    {
      name: 'groups',
      type: 'array',
      label: 'Keuzes',
      labels: { singular: 'Keuze', plural: 'Keuzes' },
      minRows: 1,
      maxRows: 3,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', label: 'Knop', required: true },
            {
              name: 'sub',
              type: 'text',
              label: 'Toelichting',
              admin: { description: 'Bijvoorbeeld "Jeugd vanaf 4 jaar".' },
            },
          ],
        },
        { name: 'info', type: 'textarea', label: 'Korte uitleg' },
        {
          name: 'steps',
          type: 'array',
          label: 'Stappen',
          labels: { singular: 'Stap', plural: 'Stappen' },
          fields: [{ name: 'text', type: 'text', label: 'Stap', required: true }],
        },
        {
          name: 'fees',
          type: 'array',
          label: 'Tarieven',
          labels: { singular: 'Tarief', plural: 'Tarieven' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'category', type: 'text', label: 'Categorie', required: true },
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
          type: 'row',
          fields: [
            { name: 'ctaLabel', type: 'text', label: 'Knop' },
            { name: 'ctaUrl', type: 'text', label: 'Link van de knop' },
          ],
        },
        {
          name: 'contact',
          type: 'relationship',
          relationTo: 'contacts',
          label: 'Contactpersoon',
        },
      ],
    },
    {
      name: 'volunteer',
      type: 'group',
      label: 'Vrijwilligerswerk',
      fields: [
        { name: 'title', type: 'text', label: 'Titel', defaultValue: 'Vrijwilligerswerk' },
        { name: 'text', type: 'textarea', label: 'Tekst' },
        {
          type: 'row',
          fields: [
            {
              name: 'linkLabel',
              type: 'text',
              label: 'Link',
              defaultValue: 'Bekijk de mogelijkheden',
            },
            {
              name: 'url',
              type: 'text',
              label: 'Adres van de link',
              defaultValue: '/vrijwilligers/vrijwilligerswerk',
            },
          ],
        },
      ],
    },
    {
      name: 'cancel',
      type: 'group',
      label: 'Opzeggen',
      fields: [
        { name: 'title', type: 'text', label: 'Titel', defaultValue: 'Opzeggen' },
        { name: 'text', type: 'textarea', label: 'Tekst' },
        {
          name: 'contact',
          type: 'relationship',
          relationTo: 'contacts',
          label: 'Contactpersoon',
        },
      ],
    },
  ],
}
