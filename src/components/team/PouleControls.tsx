import React from 'react'

export type PouleChoice = { value: string; label: string }

type Props = {
  title: string
  /**
   * The dropdown (poule, phase, period). Left out with one choice, unless there is a toggle:
   * then it stays (disabled), so switching the toggle does not move the controls.
   */
  choices?: PouleChoice[]
  value?: string
  onChange?: (value: string) => void
  /** A FilterToggle under the dropdown, just as wide. */
  toggle?: React.ReactNode
  subtitle?: string
}

/** The head of every team tab: the title, and on the right the dropdown with a toggle under it. */
export default function PouleControls({
  title,
  choices = [],
  value,
  onChange,
  toggle,
  subtitle,
}: Props) {
  return (
    <>
      <div className="league-controls">
        <h2 className="league-title">{title}</h2>
        {(choices.length > 1 || toggle) && (
          <div className="league-controls-right">
            {(choices.length > 1 || (toggle && choices.length === 1)) && (
              <select
                className="league-fase-select"
                disabled={choices.length < 2}
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
              >
                {choices.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
            {toggle}
          </div>
        )}
      </div>
      {subtitle && <p className="league-subtitle">{subtitle}</p>}
    </>
  )
}
