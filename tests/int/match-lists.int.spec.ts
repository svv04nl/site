// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { groupByDay, uniqueMatches } from '@/lib/clubdata/transform'
import { withinWeeks } from '@/lib/clubdata/paging'
import { matchCardProps } from '@/lib/clubdata/match-card'
import { linesFor } from '@/components/MatchEvents'

const m = (matchCode: number, dayKey: string) => ({ matchCode, dayKey })

describe('groupByDay', () => {
  const matches = [m(1, '2026-12-19'), m(2, '2026-12-05'), m(3, '2026-12-19')]

  it('groups per day, oldest first by default, keeping the order within a day', () => {
    const days = groupByDay(matches)
    expect(days.map((d) => d.dayKey)).toEqual(['2026-12-05', '2026-12-19'])
    expect(days[1].matches.map((x) => x.matchCode)).toEqual([1, 3])
    expect(days[0].label).toBe('Zaterdag 5 december 2026')
  })

  it('puts the newest day first for results', () => {
    expect(groupByDay(matches, 'desc').map((d) => d.dayKey)).toEqual(['2026-12-19', '2026-12-05'])
  })

  it('gives matches without a date an empty label', () => {
    expect(groupByDay([m(4, 'unknown')])[0].label).toBe('')
  })
})

describe('uniqueMatches', () => {
  it('keeps the first match per match code', () => {
    const first = { matchCode: 1, kind: 'beker' }
    expect(
      uniqueMatches([first, { matchCode: 1, kind: 'competitie' }, { matchCode: 2, kind: 'x' }]),
    ).toEqual([first, { matchCode: 2, kind: 'x' }])
  })
})

describe('withinWeeks', () => {
  const today = new Date('2026-12-05T12:00:00')
  const list = [m(1, '2026-12-05'), m(2, '2026-12-25'), m(3, '2026-12-26'), m(4, 'unknown')]

  it('keeps three weeks ahead (today up to, not including, the same weekday three weeks on)', () => {
    const { shown, hasMore } = withinWeeks(list, 3, 'ahead', today)
    expect(shown.map((x) => x.matchCode)).toEqual([1, 2, 4])
    expect(hasMore).toBe(true)
  })

  it('looks back for results', () => {
    const results = [m(1, '2026-12-05'), m(2, '2026-11-15'), m(3, '2026-11-14')]
    const { shown, hasMore } = withinWeeks(results, 3, 'back', today)
    expect(shown.map((x) => x.matchCode)).toEqual([1, 2])
    expect(hasMore).toBe(true)
    expect(withinWeeks(results, 6, 'back', today).hasMore).toBe(false)
  })
})

describe('matchCardProps', () => {
  const base = {
    matchCode: 7,
    date: 'za 5 dec',
    homeTeam: "SVV'04 1",
    awayTeam: 'Dwingeloo 1',
    isOwnHome: true,
    isOwnAway: false,
    isOwn: true,
    status: 'Uitgespeeld',
    weekKey: '2026-11-30',
    dayKey: '2026-12-05',
  }

  it('gives a result its score, kind and link, without the date under a day heading', () => {
    const props = matchCardProps({ ...base, kind: 'beker', score: '5 - 2' }, { withDate: false })
    expect(props).toMatchObject({ score: '5 - 2', kind: 'beker', href: '/wedstrijd/7' })
    expect(props.date).toBeUndefined()
    expect(props.time).toBeUndefined()
  })

  it('shows the status instead of a score for a match that was not played', () => {
    expect(
      matchCardProps({ ...base, kind: 'competitie', score: '', status: 'Afgelast' }).score,
    ).toBe('Afgelast')
  })

  it('gives a programma match its time and venue', () => {
    const props = matchCardProps({
      ...base,
      time: '14:30',
      venue: 'Sportpark',
      venuePlaats: 'Schoonebeek',
      competitie: '',
      status: 'Te spelen',
    })
    expect(props).toMatchObject({ time: '14:30', venue: 'Sportpark', date: 'za 5 dec' })
    expect(props.score).toBeUndefined()
  })
})

describe('linesFor (match page goals and cards)', () => {
  const ev = (
    soort: string,
    teamtype: string,
    spelernaam: string,
    minuut: number,
    toevoeging = '',
  ) => ({
    soort,
    teamtype,
    spelernaam,
    minuut,
    toevoeging,
  })
  const events = [
    ev('Doelpunt', 'Thuisteam', 'Jan', 34),
    ev('Doelpunt', 'Uitteam', 'Piet', 12, 'eigen doelpunt'),
    ev('Gele kaart', 'Uitteam', 'Klaas', 50),
    ev('Rode kaart', 'Thuisteam', '', 80),
  ]

  it('counts an own goal for the other side, in minute order', () => {
    const home = linesFor(events, 'thuisteam')
    expect(home.goals.map((g) => [g.name, g.minute])).toEqual([
      ['Eigen doelpunt tegenstander', '12'],
      ['Jan', '34'],
    ])
    expect(linesFor(events, 'uitteam').goals).toEqual([])
  })

  it('lists cards per side, a hidden name as Afgeschermd', () => {
    expect(linesFor(events, 'thuisteam').cards).toMatchObject([{ name: 'Afgeschermd', red: true }])
    expect(linesFor(events, 'uitteam').cards).toMatchObject([{ name: 'Klaas', red: false }])
  })
})
