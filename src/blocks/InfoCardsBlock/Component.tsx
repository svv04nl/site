import React from 'react'
import type { Contact } from '@/payload-types'
import { ContactPerson } from '@/components/ui/ContactPerson'
import { contactId, resolveContacts } from '@/lib/membership'

type ContactRef = Contact | number | string | null | undefined

type Props = {
  cards?:
    | { id?: string | null; title?: string | null; text?: string | null; contact?: ContactRef }[]
    | null
}

export default async function InfoCardsBlockComponent({ cards }: Props) {
  const shown = (cards ?? []).filter((c) => c.title && c.text)
  if (shown.length === 0) {
    return null
  }
  const contacts = await resolveContacts(shown.map((c) => c.contact))

  return (
    <div className="info-cards">
      {shown.map((card, i) => {
        const id = contactId(card.contact)
        const contact = id ? contacts.get(id) : undefined
        return (
          <div key={card.id ?? i} className="info-card">
            <h3>{card.title}</h3>
            <p>{card.text}</p>
            {contact && (
              <div className="info-card-contact">
                <ContactPerson contact={contact} linkEmailToContactForm layout="card" />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
