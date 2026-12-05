'use client'

import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { matchEventsQuery } from '@/lib/clubdata/queries'
import type { RawWedstrijdEvenement } from '@/lib/clubdata/types'

type Side = 'thuisteam' | 'uitteam'
type Line = { key: string; name: string; minute: string; red?: boolean }

const sideOf = (e: RawWedstrijdEvenement) => (e.teamtype ?? '').toLowerCase()
const isOwnGoal = (e: RawWedstrijdEvenement) => /eigen/i.test(e.toevoeging ?? '')
const byMinute = (a: Line, b: Line) => (parseInt(a.minute) || 0) - (parseInt(b.minute) || 0)

/**
 * The goals and cards of one side. An own goal counts for the other side, so the goals add up
 * to the score; a player who keeps his name private shows as "Afgeschermd".
 */
export function linesFor(events: RawWedstrijdEvenement[], side: Side) {
  const line = (e: RawWedstrijdEvenement, i: number): Line => ({
    key: `${e.soort}-${e.minuut}-${i}`,
    name: isOwnGoal(e) ? 'Eigen doelpunt tegenstander' : e.spelernaam?.trim() || 'Afgeschermd',
    minute: String(e.minuut ?? ''),
    red: /rood|rode/i.test(e.soort),
  })
  const goals = events
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => /doelpunt/i.test(e.soort) && (sideOf(e) === side) !== isOwnGoal(e))
    .map(({ e, i }) => line(e, i))
    .sort(byMinute)
  const cards = events
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => sideOf(e) === side && /kaart/i.test(e.soort))
    .map(({ e, i }) => line(e, i))
    .sort(byMinute)
  return { goals, cards }
}

function BallIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="match-events__ball"
    >
      <circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7l4 3-1.5 4.5h-5L8 10z" fill="currentColor" />
    </svg>
  )
}

const minuteText = (minute: string) => (minute ? ` · ${minute}'` : '')

/** "Doelpunten en kaarten" on the match page, per team. Hidden when the bond has none. */
export default function MatchEvents({
  wedstrijdcode,
  homeTeam,
  awayTeam,
}: {
  wedstrijdcode: number
  homeTeam: string
  awayTeam: string
}) {
  const { data } = useQuery(matchEventsQuery(wedstrijdcode))
  const events = data ?? []
  const sides = [
    { side: 'thuisteam' as const, name: homeTeam },
    { side: 'uitteam' as const, name: awayTeam },
  ].map((s) => ({ ...s, ...linesFor(events, s.side) }))

  if (sides.every((s) => s.goals.length === 0 && s.cards.length === 0)) {
    return null
  }

  return (
    <section className="wedstrijd-section">
      <h2 className="wedstrijd-section-title">Doelpunten en kaarten</h2>
      <div className="match-events">
        {sides.map(({ side, name, goals, cards }) => (
          <div key={side} className="card match-events__team">
            <h3 className="match-events__team-name">{name}</h3>
            {goals.length === 0 && cards.length === 0 && (
              <p className="match-events__none">Geen doelpunten of kaarten.</p>
            )}
            {goals.length > 0 && (
              <>
                <h4 className="match-events__title">Doelpunten</h4>
                <ul className="match-events__list">
                  {goals.map((g) => (
                    <li key={g.key}>
                      <BallIcon />
                      {g.name}
                      {minuteText(g.minute)}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {cards.length > 0 && (
              <>
                <h4 className="match-events__title">Kaarten</h4>
                <ul className="match-events__list">
                  {cards.map((c) => (
                    <li key={c.key}>
                      <span
                        className={`match-events__card${c.red ? ' match-events__card--red' : ''}`}
                        aria-label={c.red ? 'Rode kaart' : 'Gele kaart'}
                      />
                      {c.name}
                      {minuteText(c.minute)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
