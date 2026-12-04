'use client'

import React, { useState } from 'react'

// Uses the contact form styles (styles/pages/_contact.scss).
export default function WhatsappRequestBlockComponent() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setStatus('sending')
    try {
      const res = await fetch('/api/whatsapp-aanvraag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('naam'),
          email: data.get('email'),
          note: data.get('wie'),
          website: data.get('website'),
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error)
      }
      setStatus('sent')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : '')
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="contact-form-success">
        <p>
          Bedankt! Je aanvraag is naar de secretaris gestuurd. Na goedkeuring krijg je de link per
          mail.
        </p>
      </div>
    )
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <div className="contact-form-field">
        <label htmlFor="wa-naam">Naam</label>
        <input id="wa-naam" name="naam" type="text" autoComplete="name" required />
      </div>
      <div className="contact-form-field">
        <label htmlFor="wa-email">E-mail</label>
        <input id="wa-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="contact-form-field">
        <label htmlFor="wa-wie">Wie ben je?</label>
        <textarea
          id="wa-wie"
          name="wie"
          rows={3}
          placeholder="Bijv. ouder van een speler uit JO11-2, speler van heren 3 of vrijwilliger"
          required
        />
      </div>
      {/* Honeypot: hidden from people, bots fill it in. */}
      <input
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-9999px' }}
      />
      {status === 'error' && (
        <p className="contact-form-error">
          {error || 'Versturen is niet gelukt. Probeer het opnieuw.'}
        </p>
      )}
      <button className="contact-form-submit" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Versturen…' : 'Vraag toegang aan'}
      </button>
    </form>
  )
}
