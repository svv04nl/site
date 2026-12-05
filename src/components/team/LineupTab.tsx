'use client'

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import cx from 'classnames'
import { lineupQuery } from '@/lib/clubdata/queries'
import type { PouleInfo } from '@/lib/clubdata/types'
import PouleControls from '@/components/team/PouleControls'

type Props = {
  poules: PouleInfo[]
  initialIndex?: number
}

export default function LineupTab({ poules, initialIndex = 0 }: Props) {
  const [explicitIndex, setExplicitIndex] = useState<number | undefined>(undefined)

  const selectedIndex = explicitIndex ?? initialIndex
  const selectedPoule = poules[selectedIndex]
  const poulecode = selectedPoule?.poulecode

  const { data: entries, isLoading, isError } = useQuery(lineupQuery(poulecode))

  if (!poulecode) {
    return <p className="league-empty">Geen competitiegegevens beschikbaar.</p>
  }

  return (
    <div>
      <PouleControls
        title="Indeling"
        choices={poules.map((p, i) => ({ value: String(i), label: p.klasse }))}
        value={String(selectedIndex)}
        onChange={(value) => setExplicitIndex(Number(value))}
        subtitle={selectedPoule?.klassepoule}
      />

      {isError && <p className="league-error">Gegevens konden niet worden geladen.</p>}

      {!isError && entries ? (
        <div className={cx('loading-fade', { 'is-loading': isLoading })}>
          <table className="league-table league-lineup-table">
            <colgroup>
              <col className="col-pos" />
              <col className="col-lineup-team" />
              <col className="col-lineup-day" />
              <col className="col-lineup-time" />
            </colgroup>
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th>Speeldag</th>
                <th>Starttijd</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={i} className={cx({ 'league-table-own-row': e.isOwn })}>
                  <td className="league-table-pos" data-label="#">
                    {e.speelnummer}
                  </td>
                  <td className={cx('league-table-name', { 'is-own': e.isOwn })} data-label="Team">
                    {e.teamName}
                  </td>
                  <td data-label="Speeldag">{e.speeldag}</td>
                  <td data-label="Starttijd">{e.starttijd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        !isError &&
        !isLoading && <p className="league-empty">Indelingsgegevens worden binnenkort geladen.</p>
      )}
    </div>
  )
}
