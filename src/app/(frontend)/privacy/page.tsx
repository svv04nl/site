import React from 'react'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import { privacyMarkdown } from '@/content/privacy'
import { SetBreadcrumb } from '@/components/BreadcrumbContext'
import { SectionHeader } from '@/components/ui/SectionHeader'

export const metadata = { title: "SVV'04 - Privacyverklaring" }

export default function PrivacyPage() {
  return (
    <main className="page">
      <SetBreadcrumb crumbs={[{ label: 'Home', href: '/' }, { label: 'Privacyverklaring' }]} />

      <div className="page-inner">
        <SectionHeader
          as="h1"
          title="Privacyverklaring"
          subtitle="Laatst bijgewerkt: oktober 2026"
        />
        <div className="static-page-body">
          <ReactMarkdown>{privacyMarkdown}</ReactMarkdown>
        </div>
      </div>
    </main>
  )
}
