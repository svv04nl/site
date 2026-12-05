import React from 'react'
import cx from 'classnames'

export type FilterOption<T> = { value: T; label: string }

/** A row of buttons of which one is active: Thuis/Uit/Alle, Ons team/Hele poule, periods, ... */
export default function FilterToggle<T extends string | number | boolean>({
  options,
  value,
  onChange,
}: {
  options: FilterOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="league-filter-toggle">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          className={cx('league-filter-btn', { 'is-active': option.value === value })}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
