'use client'

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { standingsQuery, periodStandingQuery, periodNumbersQuery } from '@/lib/clubdata/queries'
import StandingTable from '@/components/ui/StandingTable'
import FilterToggle from '@/components/ui/FilterToggle'
import type { PouleInfo } from '@/lib/clubdata/types'
import cx from 'classnames'

type Props = {
  poules: PouleInfo[]
  initialIndex?: number
}

type Mode = 'seizoen' | number // number = periodeNummer

export default function StandingsTab({ poules, initialIndex = 0 }: Props) {
  const [mode, setMode] = useState<Mode>('seizoen')
  const [explicitIndex, setExplicitIndex] = useState<number | undefined>(undefined)

  const selectedIndex = explicitIndex ?? initialIndex
  const selectedPoule = poules[selectedIndex]
  const poulecode = selectedPoule?.poulecode

  const { data: periodes } = useQuery(periodNumbersQuery(poulecode))

  const hasPeriodes = (periodes?.length ?? 0) > 0
  const isPeriodeMode = mode !== 'seizoen'
  const periodeNummer = isPeriodeMode ? (mode as number) : 1

  const {
    data: seizoenStanding,
    isLoading: seizoenLoading,
    isError: seizoenError,
  } = useQuery(standingsQuery(isPeriodeMode ? undefined : poulecode))

  const {
    data: periodeStanding,
    isLoading: periodeLoading,
    isError: periodeError,
  } = useQuery(periodStandingQuery(isPeriodeMode ? poulecode : undefined, periodeNummer))

  const standing = isPeriodeMode ? periodeStanding : seizoenStanding
  const isLoading = isPeriodeMode ? periodeLoading : seizoenLoading
  const isError = isPeriodeMode ? periodeError : seizoenError
  const hasStandings = !isError && standing?.length !== 0

  if (!hasStandings) {
    return (
      <div className="league-no-standings">
        <h2 className="league-no-standings-title">Geen uitslagen en standen</h2>
        <p className="league-no-standings-body">
          Bij deze competitie worden geen uitslagen en standen weergegeven. De spelers in deze
          leeftijdscategorieën bevinden zich in een ontwikkelfase, waarbij de competitie geen doel
          maar een middel is dat bijdraagt aan het spelplezier en de individuele ontwikkeling.
        </p>
      </div>
    )
  }

  if (!poulecode) {
    return <p className="league-empty">Geen competitiegegevens beschikbaar.</p>
  }

  const handlePouleChange = (index: number) => {
    setExplicitIndex(index)
    setMode('seizoen')
  }

  return (
    <div>
      <div className="league-controls">
        <h2 className="league-title">Stand</h2>
        <div className="league-controls-right">
          {hasPeriodes && (
            <FilterToggle<Mode>
              options={[
                { value: 'seizoen', label: 'Seizoen' },
                ...periodes!.map((p) => ({
                  value: p.periodenummer,
                  label: `Periode ${p.periodenummer}`,
                })),
              ]}
              value={mode}
              onChange={setMode}
            />
          )}
          {!isPeriodeMode && poules.length > 1 && (
            <select
              className="league-fase-select"
              value={selectedIndex}
              onChange={(e) => handlePouleChange(Number(e.target.value))}
            >
              {poules.map((p, i) => (
                <option key={p.poulecode} value={i}>
                  {p.klasse}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {selectedPoule?.klassepoule && (
        <p className="league-subtitle">
          {isPeriodeMode
            ? `${selectedPoule.klassepoule} (Periode ${periodeNummer})`
            : selectedPoule.klassepoule}
        </p>
      )}

      {isError && <p className="league-error">Gegevens konden niet worden geladen.</p>}

      <div className={cx('loading-fade', { 'is-loading': isLoading })}>
        <StandingTable rows={standing ?? []} />
      </div>
    </div>
  )
}
