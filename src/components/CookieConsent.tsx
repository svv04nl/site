'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Popup } from '@/components/ui/Popup'
import { saveCookieConsent, useCookieConsent, type CookieConsent } from '@/lib/cookie-consent'

const Icon = ({ name, size = 18 }: { name: 'close' | 'sliders'; size?: number }) => (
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
  </svg>
)

const Eyebrow = () => <span className="cookie-eyebrow">Cookies</span>

// The "Cookies" link in the footer opens the settings through this event.
const OPEN_EVENT = 'svv:cookie-instellingen'
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT))

// The pages the popup links to: there it stays away, so they can be read before choosing.
const NO_POPUP_PATHS = ['/cookies', '/privacy']

/**
 * Cookie choice. No choice yet: a popup in the middle over a blurred page (a sheet from the
 * bottom on a phone) that stays until a choice is made. "Zelf instellen" swaps it for the
 * settings, in the same shared Popup. Afterwards the "Cookies" link in the footer opens the
 * settings again. The choice only switches Microsoft Clarity (see Clarity.tsx).
 */
export function CookieConsentBanner() {
  const consent = useCookieConsent()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const open = () => setSettingsOpen(true)
    window.addEventListener(OPEN_EVENT, open)
    return () => window.removeEventListener(OPEN_EVENT, open)
  }, [])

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

  if (consent || NO_POPUP_PATHS.includes(pathname)) {
    return null
  }

  return <CookieBanner onChoose={choose} onSettings={() => setSettingsOpen(true)} />
}

/** The "Cookies" link in the footer: opens the cookie settings. */
export function CookieSettingsButton() {
  return (
    <button type="button" onClick={openCookieSettings}>
      Cookies
    </button>
  )
}

function CookieBanner({
  onChoose,
  onSettings,
}: {
  onChoose: (choice: CookieConsent) => void
  onSettings: () => void
}) {
  const titleId = useId()
  const firstRef = useRef<HTMLButtonElement>(null)

  // No onClose: the popup stays until a choice is made. The wcc-* classes carry no style: they
  // match the click list of the "I still don't care about cookies" extension, which then clicks
  // "Alles weigeren" (selector `.wcc-consent-container .wcc-btn-reject` in its
  // 0_defaultClickHandler.js). shortcut: only that extension, as long as the rule stays in its list.
  return (
    <Popup
      titleId={titleId}
      focusRef={firstRef}
      className="cookie-popup cookie-popup--banner wcc-consent-container"
    >
      <Eyebrow />
      <h2 id={titleId} className="cookie-title">
        Even over cookies
      </h2>
      <p className="cookie-text">
        We gebruiken noodzakelijke cookies om de site te laten werken. Met jouw toestemming
        gebruiken we ook cookies voor statistieken. Je keuze kun je altijd aanpassen.{' '}
        <Link href="/cookies">Lees het cookiebeleid</Link>
      </p>
      <div className="cookie-actions">
        <button
          ref={firstRef}
          type="button"
          className="btn btn--dark wcc-btn-reject"
          onClick={() => onChoose({ stats: false })}
        >
          Alles weigeren
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onChoose({ stats: true })}
        >
          Alles accepteren
        </button>
      </div>
      <button type="button" className="cookie-settings-link" onClick={onSettings}>
        <Icon name="sliders" />
        Zelf instellen
      </button>
    </Popup>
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
        niet. <Link href="/cookies">Lees het cookiebeleid</Link>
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
