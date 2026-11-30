import type { Block } from 'payload'
import { MEMBERSHIP_TARGETS } from '@/globals/MembershipFees'

/**
 * The lidmaatschap page: an intro with Bram, a choice "voor wie" with the steps, the fees and a
 * contact per group, and volunteering next to cancelling. The fees come from the global
 * "Contributie" (membership-fees), so they can change without touching the page.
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
      name: 'groups',
      type: 'array',
      label: 'Keuzes',
      labels: { singular: 'Keuze', plural: 'Keuzes' },
      minRows: 1,
      maxRows: 3,
      admin: {
        description:
          'Elke keuze toont de tarieven met dezelfde "Voor wie" uit Contributie (in het menu Globals).',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'target',
              type: 'select',
              label: 'Tarieven van',
              required: true,
              options: [...MEMBERSHIP_TARGETS],
            },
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
