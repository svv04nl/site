// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { groupByDay, uniqueMatches } from '@/lib/clubdata/transform'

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
