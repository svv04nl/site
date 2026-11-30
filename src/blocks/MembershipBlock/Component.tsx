import React from 'react'
import type { Contact } from '@/payload-types'
import {
  contactId,
  feesFor,
  findMembershipFees,
  resolveContacts,
  type FeeRow,
} from '@/lib/membership'
import { ContactPerson } from '@/components/ui/ContactPerson'
import { contactEmailHref } from '@/lib/contact-links'
import MembershipChooser, { type ChooserGroup } from '@/components/membership/MembershipChooser'

type ContactRef = Contact | number | string | null | undefined

type Group = {
  id?: string | null
  target?: string | null
  label?: string | null
  sub?: string | null
  info?: string | null
  steps?: { id?: string | null; text?: string | null }[] | null
  ctaLabel?: string | null
  ctaUrl?: string | null
  contact?: ContactRef
}

export type MembershipBlockProps = {
  intro?: {
    title?: string | null
    text?: string | null
    signupLabel?: string | null
    signupUrl?: string | null
    trialLabel?: string | null
    trialUrl?: string | null
  } | null
  choiceTitle?: string | null
  groups?: Group[] | null
  volunteer?: {
    title?: string | null
    text?: string | null
    linkLabel?: string | null
    url?: string | null
  } | null
  cancel?: { title?: string | null; text?: string | null; contact?: ContactRef } | null
}

// Same *asterisk* convention as the quote and section header blocks.
function renderTitle(title: string) {
  return title
    .split(/\*(.+?)\*/g)
    .map((part, i) =>
      i % 2 === 1 ? <span key={i}>{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>,
    )
}

const external = (url: string) =>
  url.startsWith('/') || url.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' }

export default async function MembershipBlockComponent({
  intro,
  choiceTitle,
  groups,
  volunteer,
  cancel,
}: MembershipBlockProps) {
  const [fees, contacts] = await Promise.all([
    findMembershipFees(),
    resolveContacts([...(groups ?? []).map((g) => g.contact), cancel?.contact]),
  ])
  const contactOf = (ref: ContactRef) => {
    const id = contactId(ref)
    return id ? (contacts.get(id) ?? null) : null
  }
  const cancelContact = contactOf(cancel?.contact)

  const chooserGroups: ChooserGroup[] = (groups ?? [])
    .filter((g) => g.label)
    .map((g, i) => {
      const contact = contactOf(g.contact)
      return {
        key: g.id || String(i),
        label: g.label!,
        sub: g.sub ?? '',
        info: g.info ?? '',
        steps: (g.steps ?? []).map((s) => s.text ?? '').filter(Boolean),
        ctaLabel: g.ctaLabel ?? '',
        ctaUrl: g.ctaUrl ?? '',
        fees: feesFor(fees, g.target).map((row: FeeRow) => ({
          category: row.category,
          perKwartaal: row.perKwartaal ?? '',
          perSeizoen: row.perSeizoen ?? '',
        })),
        contact: contact ? (
          <ContactPerson contact={contact} linkEmailToContactForm layout="card" />
        ) : null,
      }
    })

  return (
    <div className="membership">
      {intro?.title && (
        <section className="membership-intro">
          <div className="membership-intro-text">
            <div className="membership-intro-head">
              {/* Phone only: Bram in a circle next to the title. */}
              <span className="membership-intro-avatar" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/bram/bram-bal.webp" alt="" width={300} height={372} loading="lazy" />
              </span>
              <h2 className="membership-intro-title">{renderTitle(intro.title)}</h2>
            </div>
            {intro.text && <p>{intro.text}</p>}
            {(intro.signupUrl || intro.trialUrl) && (
              <div className="membership-actions">
                {intro.signupUrl && (
                  <a
                    className="btn btn--primary"
                    href={intro.signupUrl}
                    {...external(intro.signupUrl)}
                  >
                    {intro.signupLabel || 'Direct aanmelden'}
                  </a>
                )}
                {intro.trialUrl && (
                  <a
                    className="btn btn--outline-dark"
                    href={intro.trialUrl}
                    {...external(intro.trialUrl)}
                  >
                    {intro.trialLabel || 'Eerst proeftrainen'}
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="membership-intro-bram" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/bram/bram-bal.webp" alt="" width={300} height={372} loading="lazy" />
          </div>
        </section>
      )}

      {chooserGroups.length > 0 && (
        <section className="membership-choice">
          <div className="membership-head">
            {fees?.season && (
              <p className="membership-head-season">Contributie seizoen {fees.season}</p>
            )}
            <h2 className="membership-head-title">
              {choiceTitle || 'Voor wie is het lidmaatschap?'}
            </h2>
          </div>
          <MembershipChooser groups={chooserGroups} note={fees?.note ?? ''} />
        </section>
      )}

      {(volunteer?.text || cancel?.text) && (
        <section className="membership-pair">
          {volunteer?.text && (
            <div className="membership-card">
              <h3>{volunteer.title || 'Vrijwilligerswerk'}</h3>
              <p>{volunteer.text}</p>
              {volunteer.url && (
                <a
                  className="membership-card-link"
                  href={volunteer.url}
                  {...external(volunteer.url)}
                >
                  {volunteer.linkLabel || 'Bekijk de mogelijkheden'} →
                </a>
              )}
            </div>
          )}
          {cancel?.text && (
            <div className="membership-card">
              <h3>{cancel.title || 'Opzeggen'}</h3>
              <p>{cancel.text}</p>
              {cancelContact && (
                <p className="membership-card-contact">
                  Opzeggen of vragen over je factuur?{' '}
                  <a href={contactEmailHref(cancelContact)}>
                    {cancelContact.name}
                    {cancelContact.roles?.[0]?.title
                      ? `, ${cancelContact.roles[0].title.toLowerCase()}`
                      : ''}
                  </a>
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
