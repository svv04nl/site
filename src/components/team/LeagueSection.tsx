'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { standingsQuery } from '@/lib/clubdata/queries'
import { useTeam } from '@/components/team/TeamContext'
import { useTeamPoules } from '@/components/team/team-utils'
import TeamTabNav from '@/components/team/TeamTabNav'
import StandingsTab from '@/components/team/StandingsTab'
import TeamResultCards from '@/components/team/TeamResultCards'
import TeamRosterSection from '@/components/team/TeamRosterSection'
import ScheduleTab from '@/components/team/ScheduleTab'
import LineupTab from '@/components/team/LineupTab'
import CupTab from '@/components/team/CupTab'

// The bond keeps no standing and no results for the youngest teams (O7 to O10). When the current
// poule's standing comes back empty, the page leaves those tabs out and starts with the schedule.
const TABS = ['stand', 'programma', 'uitslagen', 'beker', 'indeling', 'spelers']
const TABS_NO_STANDINGS = ['programma', 'beker', 'indeling', 'spelers']

export default function LeagueSection() {
  const { teamcode } = useTeam()
  const {
    regularPoules,
    cupPoules,
    latestFaseIndex,
    currentPoule,
    isLoading: poulesLoading,
  } = useTeamPoules(teamcode)
  const standing = useQuery(standingsQuery(currentPoule?.poulecode))
  const showStandings = (standing.data?.length ?? 0) > 0
  const tabIds = (showStandings ? TABS : TABS_NO_STANDINGS).filter(
    (t) => t !== 'beker' || cupPoules.length > 0,
  )
  // ?tab=uitslagen etc. opens that tab directly (used by links from the assistant). Worked out on
  // every render, not only the first: "beker" only joins the tabs once the poules have loaded.
  const requestedTab = useSearchParams().get('tab')
  const hasRequestedTab = TABS.includes(requestedTab ?? '')
  const [pickedTab, setActiveTab] = useState<string | null>(null)
  const activeTab =
    pickedTab ?? (requestedTab && tabIds.includes(requestedTab) ? requestedTab : tabIds[0])
  const sectionRef = useRef<HTMLDivElement>(null)

  // Opened for a specific tab: bring that section into view instead of the team photo at the top.
  // Sections above it (next match, photo) load later and push it down, so keep correcting for a
  // few seconds, until the visitor scrolls themselves.
  useEffect(() => {
    if (!hasRequestedTab) {
      return
    }
    const scrollToSection = () => sectionRef.current?.scrollIntoView({ block: 'start' })
    scrollToSection()

    const observer = new ResizeObserver(scrollToSection)
    observer.observe(document.body)
    const stop = () => observer.disconnect()
    const timer = setTimeout(stop, 4000)
    const events = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => {
      stop()
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, stop))
    }
    // Only on arrival; switching tabs afterwards must not scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Render the tabs once that answer is in, so the tabs and the opening tab do not jump.
  if (poulesLoading || standing.isLoading) {
    return <div className="league-section" ref={sectionRef} />
  }

  return (
    <div className="league-section" ref={sectionRef}>
      <TeamTabNav tabIds={tabIds} activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="league-content">
        {activeTab === 'stand' && showStandings && (
          <StandingsTab poules={regularPoules} initialIndex={latestFaseIndex} />
        )}
        {activeTab === 'programma' && (
          <ScheduleTab
            teamcode={teamcode ?? 0}
            poules={[...regularPoules, ...cupPoules]}
            cupPoulecodes={cupPoules.map((p) => p.poulecode)}
          />
        )}
        {activeTab === 'uitslagen' && showStandings && <TeamResultCards />}
        {activeTab === 'indeling' && (
          <LineupTab poules={regularPoules} initialIndex={latestFaseIndex} />
        )}
        {activeTab === 'beker' && <CupTab poules={cupPoules} teamcode={teamcode ?? 0} />}
        {activeTab === 'spelers' && <TeamRosterSection playersOnly />}
      </div>
    </div>
  )
}
