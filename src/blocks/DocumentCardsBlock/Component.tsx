import React from 'react'
import { DOCUMENT_KINDS, type DocumentKind } from './config'
import { slugify } from '@/lib/app-api/format'
import type { Media } from '@/payload-types'

type Row = {
  id?: string | null
  title?: string | null
  kind?: DocumentKind | null
  file?: Media | number | null
  url?: string | null
  fileType?: 'pdf' | 'page' | null
  size?: string | null
}

type Props = {
  title?: string | null
  format?: string | null
  intro?: string | null
  rows?: Row[] | null
}

const kindInfo = (kind?: string | null) =>
  DOCUMENT_KINDS.find((k) => k.value === kind) ?? DOCUMENT_KINDS[0]

// Line icons (24x24, stroke) per kind of document.
const ICONS: Record<DocumentKind, React.ReactNode> = {
  statutes: (
    <>
      <path d="M3 21h18M5 21v-9M19 21v-9M9.5 21v-9M14.5 21v-9" />
      <path d="M2.5 9 12 3.5 21.5 9Z" />
    </>
  ),
  regulations: (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </>
  ),
  conduct: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  policy: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  privacy: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  document: (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
      <path d="M14 3v6h6" />
    </>
  ),
  gameFormat: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="M12 5v14" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  rules: (
    <>
      <path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2.5Z" />
      <path d="M8 7h8M8 11h6" />
    </>
  ),
  protocol: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h3" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  player: (
    <>
      <path d="M8 3 4 5.5 5.5 10 8 9v12h8V9l2.5 1L20 5.5 16 3c0 2-1.8 3-4 3s-4-1-4-3Z" />
    </>
  ),
  parent: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17.5" cy="9.5" r="2" />
      <path d="M16 14.3c2.8-.6 5 1.5 5 4.7" />
    </>
  ),
  coach: (
    <>
      <path d="M14 8h6v3.5a4.5 4.5 0 1 1-9 0V8Z" />
      <path d="M11 11H3M7 8V5" />
      <circle cx="15.5" cy="12" r="1" />
    </>
  ),
  supervisor: (
    <>
      <circle cx="10" cy="7" r="3.5" />
      <path d="M3 20c0-3.6 3-6.5 7-6.5 1.4 0 2.6.3 3.7.9" />
      <path d="m15 18 2 2 4-4" />
    </>
  ),
  referee: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h13l-2.5 4L18 12H5" />
    </>
  ),
}

function Icon({ kind }: { kind: DocumentKind }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[kind]}
    </svg>
  )
}

function formatFileSize(bytes?: number | null): string | null {
  if (!bytes) {
    return null
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const fileOf = (row: Row) => (row.file && typeof row.file === 'object' ? row.file : null)

/** An uploaded file wins over the link. */
const hrefOf = (row: Row) => fileOf(row)?.url ?? row.url

function metaOf(row: Row) {
  const file = fileOf(row)
  if (file) {
    return [file.filename?.split('.').pop()?.toUpperCase(), formatFileSize(file.filesize)]
      .filter(Boolean)
      .join(' · ')
  }
  return row.fileType === 'page' ? 'Webpagina' : ['PDF', row.size].filter(Boolean).join(' · ')
}

function DocumentCard({ row }: { row: Row }) {
  const kind = kindInfo(row.kind)
  const href = hrefOf(row)!
  // Files open in a new tab, like external links.
  const newTab = !!fileOf(row) || /^https?:\/\//.test(href)
  const meta = metaOf(row)
  return (
    <li>
      <a
        className={`document-card document-card--${kind.group}`}
        href={href}
        {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        <span className="document-card-icon">
          <Icon kind={kind.value} />
        </span>
        <span className="document-card-kind">{kind.label}</span>
        <span className="document-card-name">{row.title}</span>
        <span className="document-card-meta">
          {meta}
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </span>
      </a>
    </li>
  )
}

/** An optional header for a category (e.g. an age group) with its documents as cards side by side: club and game documents first, then per role. */
export default function DocumentCardsBlockComponent({ title, format, intro, rows }: Props) {
  const order = (row: Row) => (kindInfo(row.kind).group === 'role' ? 1 : 0)
  const items = (rows ?? [])
    .filter((row) => row.title && hrefOf(row))
    .sort((a, b) => order(a) - order(b))
  if (items.length === 0) {
    return null
  }

  return (
    <section className="document-cards" id={title ? slugify(title) : undefined}>
      {title && (
        <header className="document-cards-head">
          <h2 className="document-cards-title">{title}</h2>
          {format && <span className="document-cards-format">{format}</span>}
        </header>
      )}
      {intro && <p className="document-cards-intro">{intro}</p>}
      <ul className="document-cards-grid">
        {items.map((row, i) => (
          <DocumentCard key={row.id ?? i} row={row} />
        ))}
      </ul>
    </section>
  )
}
