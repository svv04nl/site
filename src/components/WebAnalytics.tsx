import Script from 'next/script'
import { ClarityAnalytics } from './Clarity'
import { isProduction } from '@/lib/site-env'

// Cloudflare Web Analytics (vervangt Vercel Analytics en Speed Insights; geen cookies, meet
// bezoeken en Core Web Vitals) en Microsoft Clarity. Alleen op de live Worker, niet op
// PR-previews of lokaal, en alleen als het token of project-id gezet is.
export function WebAnalytics() {
  if (!isProduction()) {
    return null
  }
  const token = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID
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
