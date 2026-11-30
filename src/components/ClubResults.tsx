'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { groupResultsByDay } from '@/lib/clubdata/transform'
import { CLUB_RESULTS_WEEKS, clubResultsQuery } from '@/lib/clubdata/queries'
import ResultsList from '@/components/ui/ResultsList'

type Filter = 'thuis' | 'uit' | 'alles'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'thuis', label: 'Thuis' },
  { value: 'uit', label: 'Uit' },
  { value: 'alles', label: 'Alle wedstrijden' },
]

/** /programma/uitslagen: the club's results of the last weeks, newest day first. */
export default function ClubResults() {
  const [filter, setFilter] = useState<Filter>('alles')
  const { data, isLoading, isError } = useQuery(clubResultsQuery(filter))
  const dayGroups = groupResultsByDay(data ?? [])

  return (
    <div className="programma-section">
      <div className="programma-controls">
        <div className="league-filter-toggle">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              className={`league-filter-btn${filter === value ? ' is-active' : ''}`}
              onClick={() => setFilter(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="programma-actions">
          <Link href="/programma" className="btn btn--outline-dark">
            Programma
          </Link>
        </div>
      </div>

      <p className="league-subtitle">Uitslagen van de afgelopen {CLUB_RESULTS_WEEKS} weken.</p>

      {isError && (
        <p className="league-error">
          Uitslagen konden niet worden geladen. Probeer het later opnieuw.
        </p>
      )}

      {!isError &&
        (isLoading && dayGroups.length === 0 ? (
          <div className="schedule-loading" aria-label="Laden…">
            <span className="schedule-spinner" />
          </div>
        ) : dayGroups.length === 0 ? (
          <p className="league-empty">Geen uitslagen gevonden.</p>
        ) : (
          dayGroups.map((group) => (
            <div key={group.dayKey} className="league-results-day">
              {group.label && <h2 className="league-day-title">{group.label}</h2>}
              <ResultsList matches={group.matches} />
            </div>
          ))
        ))}
    </div>
  )
}
