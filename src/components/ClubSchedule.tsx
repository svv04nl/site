'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useClientValue } from '@/lib/use-client-value'
import { useQuery } from '@tanstack/react-query'
import { filterScheduleByRange, type ScheduleRange } from '@/lib/clubdata/transform'
import { PAGE_WEEKS, withinWeeks } from '@/lib/clubdata/paging'
import { clubScheduleQuery } from '@/lib/clubdata/queries'
import {
  amsterdamToday,
  browserTestMode,
  testCancelledCodes,
  type CancellationTestMode,
} from '@/lib/clubdata/cancellation'
import MatchList, { MoreButton } from '@/components/ui/MatchList'
import FilterToggle, { type FilterOption } from '@/components/ui/FilterToggle'
import ProgramCalendarButton from '@/components/ProgramCalendarButton'

type Filter = 'thuis' | 'uit' | 'alles'

const FILTERS: FilterOption<Filter>[] = [
  { value: 'thuis', label: 'Thuis' },
  { value: 'uit', label: 'Uit' },
  { value: 'alles', label: 'Alle wedstrijden' },
]

type Props = {
  range?: ScheduleRange
  emptyMessage?: string
}

export default function ClubSchedule({ range, emptyMessage }: Props) {
  const [filter, setFilter] = useState<Filter>('alles')
  const [weeks, setWeeks] = useState(PAGE_WEEKS)

  const { data, isLoading, isError } = useQuery(clubScheduleQuery(filter))

  // Test mode on previews (?afgelasting=test, =veel or =alles): the same matches as in the
  // cancellation bar show as cancelled.
  const testMode = useClientValue<CancellationTestMode | null>(browserTestMode, null)
  const matches = useMemo(() => {
    if (!testMode || !data) {
      return data
    }
    const codes = testCancelledCodes(data, testMode, amsterdamToday())
    return data.map((m) => (codes.has(m.matchCode) ? { ...m, status: 'Afgelast' } : m))
  }, [data, testMode])

  // The fixed pages (vandaag, deze week, volgende week) show their own range; /programma shows
  // three weeks at a time.
  const { shown, hasMore } = range
    ? { shown: filterScheduleByRange(matches ?? [], range), hasMore: false }
    : withinWeeks(matches ?? [], weeks, 'ahead')

  return (
    <div className="programma-section">
      <div className="programma-controls">
        <FilterToggle options={FILTERS} value={filter} onChange={setFilter} />
        <div className="programma-actions">
          <Link href="/programma/uitslagen" className="btn btn--outline-dark">
            Uitslagen
          </Link>
          <ProgramCalendarButton />
        </div>
      </div>

      {isError && (
        <p className="league-error">
          Programma kon niet worden geladen. Probeer het later opnieuw.
        </p>
      )}

      {!isError && (
        <MatchList
          matches={shown}
          variant="programma"
          isLoading={isLoading}
          emptyMessage={emptyMessage ?? 'Geen wedstrijden gevonden.'}
          footer={hasMore && <MoreButton onClick={() => setWeeks((w) => w + PAGE_WEEKS)} />}
        />
      )}
    </div>
  )
}
