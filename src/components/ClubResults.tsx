'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQueries } from '@tanstack/react-query'
import { groupResultsByDay, type ResultMatch } from '@/lib/clubdata/transform'
import { CLUB_RESULTS_WEEKS, clubResultsQuery } from '@/lib/clubdata/queries'
import { ResultCard } from '@/components/team/TeamResultCards'

type Filter = 'thuis' | 'uit' | 'alles'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'thuis', label: 'Thuis' },
  { value: 'uit', label: 'Uit' },
  { value: 'alles', label: 'Alle wedstrijden' },
]

/**
 * /programma/uitslagen: the club's results as result cards, newest day first. The last week
 * first; "Meer laden" adds a week, up to CLUB_RESULTS_WEEKS.
 */
export default function ClubResults() {
  const [filter, setFilter] = useState<Filter>('alles')
  const [weeks, setWeeks] = useState(1)

  const queries = useQueries({
    queries: Array.from({ length: weeks }, (_, i) => clubResultsQuery(filter, i + 1)),
  })
  const firstLoading = queries[0]?.isLoading ?? true
  const moreLoading = queries.some((q) => q.isLoading)
  const isError = queries[0]?.isError ?? false

  const dataKey = queries.map((q) => q.dataUpdatedAt).join(',')
  const dayGroups = useMemo(() => {
    const byCode = new Map<string, ResultMatch>()
    for (const q of queries) {
      for (const m of q.data ?? []) {
        byCode.set(String(m.matchCode), m)
      }
    }
    return groupResultsByDay([...byCode.values()])
    // dataKey changes whenever one of the weeks has new data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey])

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

      {isError && (
        <p className="league-error">
          Uitslagen konden niet worden geladen. Probeer het later opnieuw.
        </p>
      )}

      {!isError &&
        (firstLoading ? (
          <div className="schedule-loading" aria-label="Laden…">
            <span className="schedule-spinner" />
          </div>
        ) : (
          <>
            {dayGroups.length === 0 && !moreLoading && (
              <p className="league-empty">Geen uitslagen in deze periode.</p>
            )}
            {dayGroups.map((group) => (
              <section key={group.dayKey} className="club-results-day">
                {group.label && <h2 className="league-day-title">{group.label}</h2>}
                <div className="club-results-grid">
                  {group.matches.map((m) => (
                    <ResultCard key={m.matchCode} m={m} showEvents={false} />
                  ))}
                </div>
              </section>
            ))}
            <div className="club-results-more">
              {weeks < CLUB_RESULTS_WEEKS || moreLoading ? (
                <button
                  type="button"
                  className="btn btn--outline-dark"
                  onClick={() => setWeeks((w) => Math.min(w + 1, CLUB_RESULTS_WEEKS))}
                  disabled={moreLoading}
                >
                  {moreLoading ? 'Laden…' : 'Meer laden'}
                </button>
              ) : (
                <p className="league-empty">Oudere uitslagen vind je op de pagina van elk team.</p>
              )}
            </div>
          </>
        ))}
    </div>
  )
}
