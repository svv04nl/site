'use client'

import React, { useState } from 'react'
import cx from 'classnames'
import { useQueries, useQuery } from '@tanstack/react-query'
import { standingsQuery, periodStandingQuery, periodNumbersQuery } from '@/lib/clubdata/queries'
import StandingTable from '@/components/ui/StandingTable'
import FilterToggle from '@/components/ui/FilterToggle'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import PouleControls, { type PouleChoice } from '@/components/team/PouleControls'
import type { PouleInfo } from '@/lib/clubdata/types'

export type Competition = 'competitie' | 'beker'

type Props = {
  regularPoules: PouleInfo[]
  cupPoules: PouleInfo[]
  initialIndex?: number
  /** Opened with ?tab=beker: start on the cup. */
  initialCompetition?: Competition
}

type Choice = PouleChoice & { poule: PouleInfo; periode?: number }

/**
 * The Stand tab. "Competitie | Beker" when a cup poule has a table (a knock-out round has none);
 * one dropdown with the phases and their periods, or the cup poules.
 */
export default function StandingsTab({
  regularPoules,
  cupPoules,
  initialIndex = 0,
  initialCompetition = 'competitie',
}: Props) {
  const periodQueries = useQueries({
    queries: regularPoules.map((p) => periodNumbersQuery(p.poulecode)),
  })
  const cupStandings = useQueries({ queries: cupPoules.map((p) => standingsQuery(p.poulecode)) })
  const cupWithTable = cupPoules.filter((_, i) => (cupStandings[i]?.data?.length ?? 0) > 0)

  const choices: Record<Competition, Choice[]> = {
    competitie: regularPoules.flatMap((poule, i) => [
      { value: String(poule.poulecode), label: poule.klasse, poule },
      ...(periodQueries[i]?.data ?? []).map(({ periodenummer }) => ({
        value: `${poule.poulecode}-${periodenummer}`,
        label: `${poule.klasse} · Periode ${periodenummer}`,
        poule,
        periode: periodenummer,
      })),
    ]),
    beker: cupWithTable.map((poule) => ({
      value: String(poule.poulecode),
      label: poule.klasse,
      poule,
    })),
  }

  const [competition, setCompetition] = useState<Competition>(initialCompetition)
  const [picked, setPicked] = useState<Partial<Record<Competition, string>>>({})
  const active = cupWithTable.length > 0 ? competition : 'competitie'
  // The current phase of the competition; the latest round of the cup.
  const fallback =
    active === 'competitie'
      ? String(regularPoules[initialIndex]?.poulecode)
      : choices.beker.at(-1)?.value
  const choice =
    choices[active].find((c) => c.value === (picked[active] ?? fallback)) ?? choices[active][0]

  const season = useQuery(standingsQuery(choice?.periode ? undefined : choice?.poule.poulecode))
  const period = useQuery(
    periodStandingQuery(choice?.periode ? choice.poule.poulecode : undefined, choice?.periode ?? 1),
  )
  const { data: standing, isLoading, isError } = choice?.periode ? period : season

  if (!choice) {
    return <p className="league-empty">Geen competitiegegevens beschikbaar.</p>
  }

  return (
    <div>
      <PouleControls
        title="Stand"
        choices={choices[active]}
        value={choice.value}
        onChange={(value) => setPicked((p) => ({ ...p, [active]: value }))}
        toggle={
          cupWithTable.length > 0 && (
            <FilterToggle<Competition>
              options={[
                { value: 'competitie', label: 'Competitie' },
                { value: 'beker', label: 'Beker' },
              ]}
              value={active}
              onChange={setCompetition}
            />
          )
        }
        subtitle={
          choice.poule.klassepoule &&
          (choice.periode
            ? `${choice.poule.klassepoule} (Periode ${choice.periode})`
            : choice.poule.klassepoule)
        }
      />

      {isError && <p className="league-error">Gegevens konden niet worden geladen.</p>}
      {isLoading && !standing && <LoadingSpinner />}
      {!isError && !isLoading && standing?.length === 0 && (
        <p className="league-empty">Geen stand gevonden.</p>
      )}
      {(standing?.length ?? 0) > 0 && (
        <div className={cx('loading-fade', { 'is-loading': isLoading })}>
          <StandingTable rows={standing ?? []} />
        </div>
      )}
    </div>
  )
}
