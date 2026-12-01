'use client'

import React, { useId, useState } from 'react'

type Props = {
  title?: string | null
  intro?: string | null
  steps?: { id?: string | null; label?: string | null; text?: string | null }[] | null
}

/** Clickable steps in a row (puppy's → JO-7 en JO-8 → ...), the chosen step's text under them. */
export default function PathwayBlockComponent({ title, intro, steps }: Props) {
  const shown = (steps ?? []).filter((s) => s.label && s.text)
  const [active, setActive] = useState(0)
  const baseId = useId()
  if (shown.length === 0) {
    return null
  }
  const current = shown[active] ?? shown[0]

  return (
    <section className="pathway">
      {title && <h2 className="pathway-title">{title}</h2>}
      {intro && <p className="pathway-intro">{intro}</p>}
      <div className="pathway-steps" role="tablist" aria-label={title ?? 'Stappen'}>
        {shown.map((step, i) => (
          <React.Fragment key={step.id ?? i}>
            {i > 0 && (
              <span className="pathway-arrow" aria-hidden="true">
                →
              </span>
            )}
            <button
              type="button"
              role="tab"
              id={`${baseId}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${baseId}-panel`}
              className={`pathway-step${i === active ? ' pathway-step--active' : ''}`}
              onClick={() => setActive(i)}
            >
              {step.label}
            </button>
          </React.Fragment>
        ))}
      </div>
      <div
        className="pathway-panel"
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${active}`}
      >
        <b>{current.label}</b>
        <p>{current.text}</p>
      </div>
    </section>
  )
}
