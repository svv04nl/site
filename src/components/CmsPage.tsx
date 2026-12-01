import React from 'react'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { SetBreadcrumb } from '@/components/BreadcrumbContext'
import { BreadcrumbJsonLd } from '@/components/BreadcrumbJsonLd'
import type { Page } from '@/payload-types'
import { cmsJsxConverters as jsxConverters } from '@/lib/cms-richtext'
import { SectionHeader } from './ui/SectionHeader'

type Props = {
  title: string
  /** Breadcrumb label; none for a page that belongs to no section (/info). */
  sectionLabel?: string
  /** Link of the breadcrumb, when the section has a page of its own (an audience). */
  sectionHref?: string
  content: Page['content']
}

/** A CMS page at full width: breadcrumb, title and content, no submenu. */
export default function CmsPage({ title, sectionLabel, sectionHref, content }: Props) {
  const crumbs = [
    { label: 'Home', href: '/' },
    ...(sectionLabel ? [{ label: sectionLabel, href: sectionHref }] : []),
    { label: title },
  ]

  return (
    <main className="page">
      <SetBreadcrumb crumbs={crumbs} />
      <BreadcrumbJsonLd
        items={crumbs.map((c) => ({ name: c.label, href: (c as { href?: string }).href }))}
      />
      {content && (
        <div className="page-inner">
          <SectionHeader as="h1" title={title} />
          <div className="static-page-body">
            <RichText data={content} converters={jsxConverters} />
          </div>
        </div>
      )}
    </main>
  )
}
