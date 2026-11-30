import Script from 'next/script'
import { ClarityAnalytics } from './Clarity'
import { isProduction } from '@/lib/site-env'

// Cloudflare Web Analytics (vervangt Vercel Analytics en Speed Insights). Geen cookies;
// meet bezoeken en Core Web Vitals. Zonder token (lokaal, previews) laadt er niets.
export function WebAnalytics() {
  const token = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN
  // Clarity alleen op de live Worker, niet op PR-previews of lokaal.
  const clarityId = isProduction() && process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID
  return (
    <>
      {token && (
        <Script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token })}
          strategy="afterInteractive"
        />
      )}
      {clarityId && <ClarityAnalytics projectId={clarityId} />}
    </>
  )
}
