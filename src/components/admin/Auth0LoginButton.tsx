'use client'
import { useSearchParams } from 'next/navigation'
import { safeReturnTo } from '@/lib/safe-return-to'

const ERRORS: Record<string, string> = {
  'geen-account':
    'Er is geen beheeraccount voor dit e-mailadres. Vraag een beheerder om je toe te voegen.',
  'niet-geverifieerd': 'Bevestig eerst je e-mailadres bij het inloggen.',
  mislukt: 'Inloggen is niet gelukt. Probeer het opnieuw.',
}

export function Auth0LoginButton() {
  const params = useSearchParams()
  const error = ERRORS[params.get('auth0') ?? '']
  const returnTo = safeReturnTo(params.get('redirect'))

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {error && (
        <p role="alert" style={{ color: 'var(--theme-error-500)', marginTop: 0 }}>
          {error}
        </p>
      )}
      <a
        href={`/auth/login?returnTo=${encodeURIComponent(returnTo)}`}
        className="btn btn--style-primary btn--size-large"
        style={{ display: 'block', textAlign: 'center', textDecoration: 'none', margin: 0 }}
      >
        Inloggen met je SVV&apos;04-account
      </a>
      <p style={{ color: 'var(--theme-elevation-500)', fontSize: '0.875rem', margin: '1rem 0 0' }}>
        Of log in met je wachtwoord:
      </p>
    </div>
  )
}
