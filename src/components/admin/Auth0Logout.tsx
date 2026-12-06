import { LogOutIcon } from '@payloadcms/ui'

// Replaces Payload's logout button: /auth/logout also ends the Auth0 session.
export function Auth0Logout() {
  return (
    // A plain link: the route handler redirects away, so no client-side navigation.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a aria-label="Uitloggen" className="nav__log-out" href="/auth/logout" title="Uitloggen">
      <LogOutIcon />
    </a>
  )
}
