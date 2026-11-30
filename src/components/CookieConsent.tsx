'use client'

import React, { useId, useRef, useState } from 'react'
import Link from 'next/link'
import { Popup } from '@/components/ui/Popup'
import { saveCookieConsent, useCookieConsent, type CookieConsent } from '@/lib/cookie-consent'

const Icon = ({ name, size = 18 }: { name: 'close' | 'sliders' | 'cookie'; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {name === 'close' && <path d="M6 6l12 12M18 6L6 18" />}
    {name === 'sliders' && (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="9" cy="7" r="2.5" fill="#fff" />
        <circle cx="15" cy="17" r="2.5" fill="#fff" />
      </>
    )}
    {name === 'cookie' && (
      <>
        <path d="M21 12.5A9 9 0 1 1 11.5 3a3 3 0 0 0 3.5 3.5 3 3 0 0 0 3 3 3 3 0 0 0 3 3z" />
        <circle cx="8.5" cy="10" r="0.6" fill="currentColor" />
        <circle cx="15" cy="15" r="0.6" fill="currentColor" />
        <circle cx="10" cy="16" r="0.6" fill="currentColor" />
      </>
    )}
  </svg>
)

const Eyebrow = () => <span className="cookie-eyebrow">Cookies</span>

/**
 * Cookie choice. No choice yet: a banner bottom left (a sheet from the bottom on a phone).
 * "Zelf instellen" opens the settings in the shared Popup. After a choice a round button bottom
 * left opens the settings again. The choice only switches Microsoft Clarity (see Clarity.tsx).
 */
export function CookieConsentBanner() {
  const consent = useCookieConsent()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const bannerTitleId = useId()

  // SSR and hydration: the choice is not known yet.
  if (consent === undefined) {
    return null
  }

  const choose = (choice: CookieConsent) => {
    saveCookieConsent(choice)
    setSettingsOpen(false)
  }

  if (settingsOpen) {
    return (
      <CookieSettings initial={consent} onChoose={choose} onClose={() => setSettingsOpen(false)} />
    )
  }

  if (consent) {
    return (
      <button
        type="button"
        className="cookie-reopen"
        aria-label="Cookie-instellingen"
        onClick={() => setSettingsOpen(true)}
      >
        <Icon name="cookie" size={24} />
      </button>
    )
  }

  return (
    <section className="cookie-banner" aria-labelledby={bannerTitleId}>
      <Eyebrow />
      <h2 id={bannerTitleId} className="cookie-title">
        Even over cookies
      </h2>
      <p className="cookie-text">
        We gebruiken noodzakelijke cookies om de site te laten werken. Met jouw toestemming
        gebruiken we ook cookies voor statistieken. Je keuze kun je altijd aanpassen.{' '}
        <Link href="/cookies">Lees het cookiebeleid</Link>
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn btn--dark" onClick={() => choose({ stats: false })}>
          Alles weigeren
        </button>
        <button type="button" className="btn btn--primary" onClick={() => choose({ stats: true })}>
          Alles accepteren
        </button>
      </div>
      <button type="button" className="cookie-settings-link" onClick={() => setSettingsOpen(true)}>
        <Icon name="sliders" />
        Zelf instellen
      </button>
    </section>
  )
}

function CookieSettings({
  initial,
  onChoose,
  onClose,
}: {
  initial: CookieConsent | null
  onChoose: (choice: CookieConsent) => void
  onClose: () => void
}) {
  const [stats, setStats] = useState(initial?.stats ?? false)
  const titleId = useId()
  const statsId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)

  return (
    <Popup titleId={titleId} focusRef={closeRef} onClose={onClose} className="cookie-popup">
      <div className="cookie-settings-head">
        <div className="cookie-settings-heading">
          <Eyebrow />
          <h2 id={titleId} className="cookie-title">
            Cookie-instellingen
          </h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="popup-close"
          aria-label="Sluiten"
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      <p className="cookie-text">
        Kies welke cookies je toestaat. Noodzakelijke cookies staan altijd aan, anders werkt de site
        niet.
      </p>
      <ul className="cookie-categories">
        <li>
          <span className="cookie-category">
            <span className="cookie-category-label">Noodzakelijk</span>
            <span className="cookie-category-desc">
              Nodig om de site te laten werken, zoals het onthouden van je cookiekeuze.
            </span>
          </span>
          <span className="cookie-always">Altijd aan</span>
        </li>
        <li>
          <span className="cookie-category">
            <span id={statsId} className="cookie-category-label">
              Statistieken
            </span>
            <span className="cookie-category-desc">
              Bezoekcijfers via Microsoft Clarity, zodat we zien welke pagina’s goed werken.
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={stats}
            aria-labelledby={statsId}
            className="cookie-switch"
            onClick={() => setStats((v) => !v)}
          >
            <span />
          </button>
        </li>
      </ul>
      <div className="cookie-actions cookie-actions--three">
        <button
          type="button"
          className="btn btn--outline-dark"
          onClick={() => onChoose({ stats: false })}
        >
          Alles weigeren
        </button>
        <button type="button" className="btn btn--dark" onClick={() => onChoose({ stats })}>
          Keuze opslaan
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onChoose({ stats: true })}
        >
          Alles accepteren
        </button>
      </div>
    </Popup>
  )
}
