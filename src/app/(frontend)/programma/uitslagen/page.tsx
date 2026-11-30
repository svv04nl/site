import React from 'react'
import type { Metadata } from 'next'
import ClubResults from '@/components/ClubResults'
import { SetBreadcrumb } from '@/components/BreadcrumbContext'
import { SectionHeader } from '@/components/ui/SectionHeader'

export const metadata: Metadata = { title: "SVV'04 - Uitslagen" }

export default function ProgrammaUitslagenPage() {
  return (
    <main className="page">
      <SetBreadcrumb
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Programma', href: '/programma' },
          { label: 'Uitslagen' },
        ]}
      />

      <div className="page-inner">
        <SectionHeader as="h1" title="Uitslagen" />
        <ClubResults />
      </div>
    </main>
  )
}
