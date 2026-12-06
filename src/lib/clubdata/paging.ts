import { addDays, format } from 'date-fns'

/** Every match list shows this many weeks at first; "Meer laden" adds as many again. */
export const PAGE_WEEKS = 3

/**
 * The matches within `weeks` weeks from today: ahead for a programma, back for results.
 * Matches without a date stay in. `hasMore` tells whether anything was left out.
 */
export function withinWeeks<M extends { dayKey: string }>(
  matches: M[],
  weeks: number,
  direction: 'ahead' | 'back',
  today = new Date(),
): { shown: M[]; hasMore: boolean } {
  const edge = format(addDays(today, direction === 'ahead' ? weeks * 7 : -weeks * 7), 'yyyy-MM-dd')
  const inRange = (m: M) =>
    m.dayKey === 'unknown' || (direction === 'ahead' ? m.dayKey < edge : m.dayKey > edge)
  const shown = matches.filter(inRange)
  return { shown, hasMore: shown.length < matches.length }
}
