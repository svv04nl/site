import React from 'react'
import StandingTable from '@/components/ui/StandingTable'
import type { StandingsCardData } from '@/lib/ai/card-types'

/** Compact league table in the chat; the same table as the Stand tab on the team page. */
export default function StandingsCard({ table }: { table: StandingsCardData }) {
  return (
    <div className="assistant-standings">
      <p className="assistant-standings__title">{table.title}</p>
      <div className="assistant-standings__scroll">
        <StandingTable rows={table.rows.map((r) => ({ ...r, teamName: r.team }))} compact />
      </div>
    </div>
  )
}
