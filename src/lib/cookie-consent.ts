'use client'

import { useSyncExternalStore } from 'react'

// The visitor's cookie choice, kept in localStorage (that is the necessary part: remembering the
// choice). Only `stats` exists, because Microsoft Clarity is the only thing that needs consent:
// Cloudflare Web Analytics sets no cookies.

export type CookieConsent = { stats: boolean }

const KEY = 'svv-cookies'
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  // A choice made in another tab counts here too.
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function parse(raw: string | null): CookieConsent | null {
  try {
    const value = raw ? JSON.parse(raw) : null
    return value && typeof value.stats === 'boolean' ? { stats: value.stats } : null
  } catch {
    return null
  }
}

/** The stored choice: `undefined` during SSR and hydration, `null` while nothing was chosen. */
export function useCookieConsent(): CookieConsent | null | undefined {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined)
  return raw === undefined ? undefined : parse(raw)
}

export function saveCookieConsent(consent: CookieConsent) {
  try {
    localStorage.setItem(KEY, JSON.stringify(consent))
  } catch {
    // Storage blocked: the banner comes back on the next page.
  }
  listeners.forEach((l) => l())
}
