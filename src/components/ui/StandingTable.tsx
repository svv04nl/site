import React from 'react'
import cx from 'classnames'
import ClubLogo from '@/components/ClubLogo'

export type StandingTableRow = {
  position: number
  teamName: string
  clubRelatiecode?: string
  isOwn?: boolean
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor?: number
  goalsAgainst?: number
  goalDiff: number
  points: number
  note?: string
}

const NoteHeaderIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-label="Aantekening"
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
)

const NoteIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" stroke="white" strokeWidth="2" />
    <line x1="12" y1="16" x2="12.01" y2="16" stroke="white" strokeWidth="2" />
  </svg>
)

/**
 * A league table: the Stand tab on the team page and, `compact` (no goals for/against, no
 * notes), the standings card in the assistant.
 */
export default function StandingTable({
  rows,
  compact = false,
}: {
  rows: StandingTableRow[]
  compact?: boolean
}) {
  return (
    <table className="league-table">
      <thead>
        <tr>
          <th>#</th>
          <th />
          <th>Team</th>
          <th title="Gespeeld">GW</th>
          <th title="Gewonnen">W</th>
          <th title="Gelijk">G</th>
          <th title="Verloren">V</th>
          {!compact && <th title="Doelpunten voor">DV</th>}
          {!compact && <th title="Doelpunten tegen">DT</th>}
          <th title="Doelsaldo">DS</th>
          {!compact && (
            <th>
              <NoteHeaderIcon />
            </th>
          )}
          <th title="Punten">P</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.position} className={cx({ 'league-table-own-row': row.isOwn })}>
            <td className="league-table-pos">{row.position}</td>
            <td className="league-table-logo-cell">
              <ClubLogo
                clubcode={row.clubRelatiecode}
                name={row.teamName}
                className="league-table-logo"
              />
            </td>
            <td className={cx('league-table-name', { 'is-own': row.isOwn })}>{row.teamName}</td>
            <td>{row.played}</td>
            <td>{row.won}</td>
            <td>{row.drawn}</td>
            <td>{row.lost}</td>
            {!compact && <td>{row.goalsFor}</td>}
            {!compact && <td>{row.goalsAgainst}</td>}
            <td>{row.goalDiff}</td>
            {!compact && (
              <td className="league-table-note-cell">
                {row.note && (
                  <span className="league-table-note-icon" title={row.note} aria-label={row.note}>
                    <NoteIcon />
                  </span>
                )}
              </td>
            )}
            <td className="league-table-pts">{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
