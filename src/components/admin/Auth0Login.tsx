import { auth0Config } from '@/lib/auth0'
import { Auth0LoginButton } from './Auth0LoginButton'

// Above Payload's password form on the admin login page. Hidden when Auth0 is not configured.
export function Auth0Login() {
  return auth0Config() ? <Auth0LoginButton /> : null
}
