'use client'

import React, { useEffect } from 'react'

/**
 * The site's popup: a window in the middle on a computer, a sheet from the bottom on a phone,
 * over a dark shade. Used by the cancellation popup and the cookie popup. While open, focus
 * goes to `focusRef` (usually the close button), Escape and a click on the shade close it
 * (without `onClose` they do nothing: a choice is required), the page behind stays still and
 * Bram's button is hidden (`data-popup-open` on <html>, see _popup.scss).
 */
export function Popup({
  titleId,
  focusRef,
  onClose,
  className,
  children,
}: {
  titleId: string
  focusRef: React.RefObject<HTMLElement | null>
  onClose?: () => void
  className?: string
  children: React.ReactNode
}) {
  useEffect(() => {
    focusRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.()
      }
    }
    document.addEventListener('keydown', onKey)
    // Scrolling the page behind made the phone's address bar move, and the popup jumped with it.
    const html = document.documentElement
    const previous = [html.style.overflow, document.body.style.overflow]
    html.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    html.dataset.popupOpen = ''
    return () => {
      document.removeEventListener('keydown', onKey)
      delete html.dataset.popupOpen
      ;[html.style.overflow, document.body.style.overflow] = previous
    }
    // Runs once per opening; onClose may be a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={className ? `popup ${className}` : 'popup'}>
      <div className="popup-shade" onClick={onClose} aria-hidden="true" />
      <div className="popup-box" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {children}
      </div>
    </div>
  )
}
