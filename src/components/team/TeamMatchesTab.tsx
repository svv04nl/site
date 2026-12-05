'use client'

import React, { useState } from 'react'
import MatchList, { MoreButton } from '@/components/ui/MatchList'
import FilterToggle from '@/components/ui/FilterToggle'
import PouleControls from '@/components/team/PouleControls'
import {
  OWN_FILTER,
  useCupElimination,
  useOwnResults,
  useOwnSchedule,
  usePouleMatches,
} from '@/components/team/team-utils'
import { PAGE_WEEKS, withinWeeks } from '@/lib/clubdata/paging'
import type { ListMatch } from '@/lib/clubdata/match-card'
import type { PouleInfo } from '@/lib/clubdata/types'

const ALL = 'all'

type Props = {
  variant: 'programma' | 'uitslagen'
  teamcode: number | null
  regularPoules: PouleInfo[]
  cupPoules: PouleInfo[]
}

/**
 * Programma or Uitslagen on a team page. By default all our matches (competition, cup and
 * friendlies); with one competition chosen, "Ons team / Hele poule". Three weeks at a time.
 */
export default function TeamMatchesTab({ variant, teamcode, regularPoules, cupPoules }: Props) {
  const [selected, setSelected] = useState(ALL)
  const [ownOnly, setOwnOnly] = useState(true)
  const [weeks, setWeeks] = useState(PAGE_WEEKS)

  const poulecode = selected === ALL ? undefined : Number(selected)
  const isCup = cupPoules.some((p) => p.poulecode === poulecode)
  const poule = [...regularPoules, ...cupPoules].find((p) => p.poulecode === poulecode)

  const ownSchedule = useOwnSchedule(variant === 'programma' ? teamcode : null)
  const ownResults = useOwnResults(variant === 'uitslagen' ? teamcode : null)
  const pouleMatches = usePouleMatches(variant, poulecode, isCup, teamcode)
  const eliminatedIn = useCupElimination(variant === 'programma' ? teamcode : null)

  const own = variant === 'programma' ? ownSchedule : { ...ownResults, matches: ownResults.results }
  const source = poule ? pouleMatches : own
  const all: ListMatch[] = source.matches
  const list = poule && ownOnly ? all.filter((m) => m.isOwn) : all
  const { shown, hasMore } = withinWeeks(list, weeks, variant === 'programma' ? 'ahead' : 'back')

  const choose = (value: string) => {
    setSelected(value)
    setWeeks(PAGE_WEEKS)
  }

  return (
    <div>
      <PouleControls
        title={variant === 'programma' ? 'Programma' : 'Uitslagen'}
        choices={[
          { value: ALL, label: variant === 'programma' ? 'Volledig programma' : 'Alle uitslagen' },
          ...[...regularPoules, ...cupPoules].map((p) => ({
            value: String(p.poulecode),
            label: p.klasse,
          })),
        ]}
        value={selected}
        onChange={choose}
        toggle={
          poule && <FilterToggle options={OWN_FILTER} value={ownOnly} onChange={setOwnOnly} />
        }
        subtitle={poule?.klassepoule}
      />

      {eliminatedIn && (!poule || isCup) && (
        <p className="cup-status cup-status--out">Uitgeschakeld in de beker · {eliminatedIn}</p>
      )}

      {source.isError ? (
        <p className="league-error">Gegevens konden niet worden geladen.</p>
      ) : (
        <MatchList
          matches={shown}
          variant={variant}
          isLoading={source.isLoading}
          emptyMessage={
            hasMore
              ? `Geen wedstrijden in de ${variant === 'programma' ? 'komende' : 'afgelopen'} ${weeks} weken.`
              : variant === 'programma'
                ? 'Nog geen wedstrijden gepland.'
                : 'Nog geen uitslagen dit seizoen.'
          }
          footer={hasMore && <MoreButton onClick={() => setWeeks((w) => w + PAGE_WEEKS)} />}
        />
      )}
    </div>
  )
}
