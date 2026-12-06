'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQueries } from '@tanstack/react-query'
import { uniqueMatches } from '@/lib/clubdata/transform'
import { PAGE_WEEKS } from '@/lib/clubdata/paging'
import { CLUB_RESULTS_WEEKS, clubResultsQuery } from '@/lib/clubdata/queries'
import MatchList, { MoreButton } from '@/components/ui/MatchList'
import FilterToggle, { type FilterOption } from '@/components/ui/FilterToggle'

type Filter = 'thuis' | 'uit' | 'alles'

const FILTERS: FilterOption<Filter>[] = [
  { value: 'thuis', label: 'Thuis' },
  { value: 'uit', label: 'Uit' },
  { value: 'alles', label: 'Alle wedstrijden' },
]

/**
 * /programma/uitslagen: the club's results in the programme's layout, newest day first. The last week
 * first; "Meer laden" adds a week, up to CLUB_RESULTS_WEEKS.
 */
export default function ClubResults() {
  const [filter, setFilter] = useState<Filter>('alles')
  const [weeks, setWeeks] = useState(PAGE_WEEKS)

  const queries = useQueries({
    queries: Array.from({ length: weeks }, (_, i) => clubResultsQuery(filter, i + 1)),
  })
  const firstLoading = queries[0]?.isLoading ?? true
  const moreLoading = queries.some((q) => q.isLoading)
  const isError = queries[0]?.isError ?? false

  const dataKey = queries.map((q) => q.dataUpdatedAt).join(',')
  // The weekly windows overlap a little; one match per code.
  const matches = useMemo(
    () => uniqueMatches(queries.flatMap((q) => q.data ?? [])),
    // dataKey changes whenever one of the weeks has new data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataKey],
  )

  return (
    <div className="programma-section">
      <div className="programma-controls">
        <FilterToggle options={FILTERS} value={filter} onChange={setFilter} />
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

      {!isError && (
        <MatchList
          matches={matches}
          variant="uitslagen"
          isLoading={firstLoading}
          emptyMessage="Geen uitslagen in deze periode."
          footer={
            weeks < CLUB_RESULTS_WEEKS || moreLoading ? (
              <MoreButton
                loading={moreLoading}
                onClick={() => setWeeks((w) => Math.min(w + PAGE_WEEKS, CLUB_RESULTS_WEEKS))}
              />
            ) : (
              <p className="league-empty">Oudere uitslagen vind je op de pagina van elk team.</p>
            )
          }
        />
      )}
    </div>
  )
}
