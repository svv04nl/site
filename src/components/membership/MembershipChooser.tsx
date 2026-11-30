'use client'

import React, { useId, useState } from 'react'

export type ChooserGroup = {
  key: string
  label: string
  sub: string
  info: string
  steps: string[]
  ctaLabel: string
  ctaUrl: string
  fees: { category: string; perKwartaal: string; perSeizoen: string }[]
  /** Rendered on the server (a ContactPerson card). */
  contact: React.ReactNode
}

type Props = {
  groups: ChooserGroup[]
  note: string
}

/** The "voor wie" tabs of the lidmaatschap block: the chosen group's steps, fees and contact. */
export default function MembershipChooser({ groups, note }: Props) {
  const [active, setActive] = useState(0)
  const baseId = useId()
  const current = groups[active] ?? groups[0]
  if (!current) {
    return null
  }
  const isInternal = current.ctaUrl.startsWith('/')

  return (
    <>
      <div className="membership-tabs" role="tablist" aria-label="Voor wie">
        {groups.map((group, i) => (
          <button
            key={group.key}
            type="button"
            role="tab"
            id={`${baseId}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${baseId}-panel`}
            className={`membership-tab${i === active ? ' membership-tab--active' : ''}`}
            onClick={() => setActive(i)}
          >
            {group.label}
          </button>
        ))}
      </div>

      <div
        className="membership-panel"
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${active}`}
      >
        <div className="membership-panel-info">
          <h3>
            {current.label}
            {current.sub && <small>{current.sub}</small>}
          </h3>
          {current.info && <p>{current.info}</p>}
          {current.steps.length > 0 && (
            <ol className="membership-steps">
              {current.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          )}
          {current.ctaLabel && current.ctaUrl && (
            <a
              className="btn btn--primary"
              href={current.ctaUrl}
              {...(isInternal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            >
              {current.ctaLabel}
            </a>
          )}
        </div>

        <div className="membership-panel-fees">
          {current.fees.length > 0 && (
            <table className="membership-fees">
              <thead>
                <tr>
                  <th scope="col">Categorie</th>
                  <th scope="col">Kwartaal</th>
                  <th scope="col">Seizoen</th>
                </tr>
              </thead>
              <tbody>
                {current.fees.map((row, i) => (
                  <tr key={i}>
                    <th scope="row">{row.category}</th>
                    <td className="membership-fees-amount">{row.perKwartaal}</td>
                    <td>{row.perSeizoen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {note && <p className="membership-fees-note">{note}</p>}
          {current.contact && <div className="membership-panel-contact">{current.contact}</div>}
        </div>
      </div>
    </>
  )
}
