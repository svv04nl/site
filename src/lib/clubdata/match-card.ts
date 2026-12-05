import type { MatchKind, ResultMatch, ScheduleMatch } from '@/lib/clubdata/transform'

/** Everything the shared MatchCard shows. Plain values only, so tools can send it as JSON. */
export type MatchCardProps = {
  /** Omit when the card sits under a heading that already shows the day. */
  date?: string
  homeTeam: string
  awayTeam: string
  homeTeamRelatiecode?: string
  awayTeamRelatiecode?: string
  isOwnHome?: boolean
  isOwnAway?: boolean
  isOwn?: boolean
  time?: string
  score?: string
  venue?: string
  status?: string
  /** Competition, cup or friendly: shown as a label on the card. */
  kind?: MatchKind
  /** Small line under the home / away club, e.g. "Kleedkamer 3". */
  homeNote?: string
  awayNote?: string
  /** "Thuis" or "Uit". Derived from isOwnHome/isOwnAway when omitted. */
  location?: 'Thuis' | 'Uit' | null
  href?: string
}

export type ListMatch = ScheduleMatch | ResultMatch

export const isResult = (m: ListMatch): m is ResultMatch => 'score' in m

/** A played match shows its score; anything else (afgelast, uitgesteld, ...) shows its status. */
export function resultText(m: ResultMatch): string {
  const played = !m.status || m.status.toLowerCase() === 'uitgespeeld'
  return played ? m.score : m.status
}

export const matchHref = (m: { matchCode: number }) => `/wedstrijd/${m.matchCode}`

/**
 * One match as MatchCard props, the same on every page: the lists, the next match, the
 * assistant. `withDate: false` when the card sits under a day heading.
 */
export function matchCardProps(m: ListMatch, { withDate = true } = {}): MatchCardProps {
  return {
    date: withDate ? m.date : undefined,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    homeTeamRelatiecode: m.homeTeamRelatiecode,
    awayTeamRelatiecode: m.awayTeamRelatiecode,
    isOwnHome: m.isOwnHome,
    isOwnAway: m.isOwnAway,
    isOwn: m.isOwn,
    venue: m.venue || undefined,
    status: m.status,
    kind: m.kind,
    ...(isResult(m) ? { score: resultText(m) } : { time: m.time }),
    href: matchHref(m),
  }
}
