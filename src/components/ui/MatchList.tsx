'use client'

import React from 'react'
import Link from 'next/link'
import cx from 'classnames'
import { useRouter } from 'next/navigation'
import ClubLogo from '@/components/ClubLogo'
import MatchCard, { KindLabel } from '@/components/ui/MatchCard'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { cancellationLabel } from '@/lib/clubdata/cancellation'
import { groupByDay, type MatchKind } from '@/lib/clubdata/transform'
import {
  isResult,
  matchCardProps,
  matchHref,
  resultText,
  type ListMatch,
} from '@/lib/clubdata/match-card'

function TeamCell({
  name,
  clubcode,
  own,
  logoFirst = true,
}: {
  name: string
  clubcode?: string
  own: boolean
  logoFirst?: boolean
}) {
  const logo = <ClubLogo clubcode={clubcode} name={name} className="league-schedule-logo" />
  const label = <span className={own ? 'league-schedule-own-name' : undefined}>{name}</span>
  return (
    <span className="league-schedule-team-cell">
      {logoFirst ? logo : label}
      {logoFirst ? label : logo}
    </span>
  )
}

/** The kind of a match in its own column. */
function KindCell({ kind }: { kind?: MatchKind }) {
  return (
    <td className="league-schedule-kind">
      <KindLabel kind={kind} />
    </td>
  )
}

/** A programma row: time, kind, home, away, venue (or the cancellation). */
function ProgrammaRow({ m }: { m: Exclude<ListMatch, { score: string }> }) {
  const cancelled = cancellationLabel(m.status)
  return (
    <>
      <td className="league-schedule-time">
        <Link href={matchHref(m)} className="league-row-link" onClick={(e) => e.stopPropagation()}>
          {cancelled ? <s>{m.time}</s> : m.time}
        </Link>
      </td>
      <KindCell kind={m.kind} />
      <td>
        <TeamCell name={m.homeTeam} clubcode={m.homeTeamRelatiecode} own={m.isOwnHome} />
      </td>
      <td>
        <TeamCell name={m.awayTeam} clubcode={m.awayTeamRelatiecode} own={m.isOwnAway} />
      </td>
      <td className="league-schedule-location">
        {cancelled ? <span className="match-status-chip">{cancelled}</span> : m.venue}
      </td>
    </>
  )
}

/** A results row: kind, home with its logo next to the score, the score, away. */
function ResultRow({ m }: { m: Extract<ListMatch, { score: string }> }) {
  const text = resultText(m)
  return (
    <>
      <KindCell kind={m.kind} />
      <td className="league-results-home">
        <TeamCell
          name={m.homeTeam}
          clubcode={m.homeTeamRelatiecode}
          own={m.isOwnHome}
          logoFirst={false}
        />
      </td>
      <td
        className={cx('league-schedule-score', { 'league-schedule-score--text': !/\d/.test(text) })}
      >
        <Link href={matchHref(m)} className="league-row-link" onClick={(e) => e.stopPropagation()}>
          {text}
        </Link>
      </td>
      <td>
        <TeamCell name={m.awayTeam} clubcode={m.awayTeamRelatiecode} own={m.isOwnAway} />
      </td>
    </>
  )
}

const COLUMNS = {
  programma: (
    <>
      <colgroup>
        <col className="col-time" />
        <col className="col-kind" />
        <col className="col-home" />
        <col className="col-away" />
        <col className="col-venue" />
      </colgroup>
      <thead>
        <tr>
          <th>Tijd</th>
          <th>Soort</th>
          <th>Thuisteam</th>
          <th>Uitteam</th>
          <th>Accommodatie</th>
        </tr>
      </thead>
    </>
  ),
  uitslagen: (
    <>
      <colgroup>
        <col className="col-kind" />
        <col />
        <col className="col-score" />
        <col />
      </colgroup>
      <thead>
        <tr>
          <th>Soort</th>
          <th className="league-results-th-home">Thuisteam</th>
          <th className="league-schedule-th-score">Uitslag</th>
          <th>Uitteam</th>
        </tr>
      </thead>
    </>
  ),
}

type Props = {
  matches: ListMatch[]
  /** Programma: oldest day first, with time and venue. Uitslagen: newest day first, with score. */
  variant: 'programma' | 'uitslagen'
  isLoading?: boolean
  emptyMessage?: string
  /** Below the list, e.g. the "Meer laden" button. */
  footer?: React.ReactNode
}

/**
 * The match list of the whole site (programma, uitslagen, team pages): per day a heading, then a
 * table on large screens and match cards on small ones. Every match shows its kind.
 */
export default function MatchList({
  matches,
  variant,
  isLoading = false,
  emptyMessage = 'Geen wedstrijden gevonden.',
  footer,
}: Props) {
  const router = useRouter()

  if (isLoading && matches.length === 0) {
    return <LoadingSpinner />
  }
  if (matches.length === 0) {
    return (
      <>
        <p className="league-empty">{emptyMessage}</p>
        {footer}
      </>
    )
  }

  const days = groupByDay(matches, variant === 'programma' ? 'asc' : 'desc')
  return (
    <div
      className={cx('match-list schedule--table-on-desktop loading-fade', {
        'is-loading': isLoading,
      })}
    >
      {days.map((day) => (
        <section key={day.dayKey} className="match-list__day">
          {day.label && <h3 className="league-day-title">{day.label}</h3>}
          <div className="league-week-table-wrap">
            <table className="league-schedule-table">
              {COLUMNS[variant]}
              <tbody>
                {day.matches.map((m) => (
                  <tr
                    key={m.matchCode}
                    className={cx('league-row--link', {
                      'league-schedule-own-row': m.isOwn,
                      'league-row--cancelled': !isResult(m) && cancellationLabel(m.status),
                    })}
                    onClick={() => router.push(matchHref(m))}
                  >
                    {isResult(m) ? <ResultRow m={m} /> : <ProgrammaRow m={m} />}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-match-list">
            {day.matches.map((m) => (
              <MatchCard key={m.matchCode} {...matchCardProps(m, { withDate: !day.label })} />
            ))}
          </div>
        </section>
      ))}
      {footer}
    </div>
  )
}

/** "Meer laden" under a match list: three more weeks. */
export function MoreButton({
  onClick,
  loading = false,
}: {
  onClick: () => void
  loading?: boolean
}) {
  return (
    <div className="match-list__more">
      <button type="button" className="btn btn--outline-dark" onClick={onClick} disabled={loading}>
        {loading ? 'Laden…' : 'Meer laden'}
      </button>
    </div>
  )
}
