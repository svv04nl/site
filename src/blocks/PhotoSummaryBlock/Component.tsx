import React from 'react'
import type { Media } from '@/payload-types'

type Props = {
  image?: Media | number | null
  title?: string | null
  text?: string | null
  items?: { id?: string | null; label?: string | null; value?: string | null }[] | null
  buttonLabel?: string | null
  buttonUrl?: string | null
  showBram?: boolean | null
}

/** Photo on the left, a grey "In het kort" panel on the right; stacked on a phone. */
export default function PhotoSummaryBlockComponent({
  image,
  title,
  text,
  items,
  buttonLabel,
  buttonUrl,
  showBram,
}: Props) {
  const photo = image && typeof image === 'object' && image.url ? image : null
  const facts = (items ?? []).filter((i) => i.label && i.value)
  const external = buttonUrl && !buttonUrl.startsWith('/')

  return (
    <section className="photo-summary">
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="photo-summary-image"
          src={photo.sizes?.teamPhoto?.url ?? photo.url!}
          alt={photo.alt ?? ''}
          width={photo.width ?? undefined}
          height={photo.height ?? undefined}
        />
      )}
      <div className="photo-summary-panel">
        <div className="photo-summary-head">
          <h2 className="photo-summary-title">{title || 'In het kort'}</h2>
          {showBram !== false && (
            <span className="photo-summary-bram" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/bram/bram-bal.webp" alt="" width={300} height={372} loading="lazy" />
            </span>
          )}
        </div>
        {text && <p className="photo-summary-text">{text}</p>}
        {facts.length > 0 && (
          <dl className="photo-summary-facts">
            {facts.map((fact, i) => (
              <div key={fact.id ?? i}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {buttonLabel && buttonUrl && (
          <a
            className="btn btn--primary photo-summary-button"
            href={buttonUrl}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {buttonLabel}
          </a>
        )}
      </div>
    </section>
  )
}
