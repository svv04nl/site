'use client'

import { useEffect } from 'react'
import Clarity from '@microsoft/clarity'
import { useCookieConsent } from '@/lib/cookie-consent'

let started = false

// Microsoft Clarity (heatmaps en sessie-opnames). WebAnalytics laadt dit alleen in productie, en
// het script start pas na toestemming voor statistieken in de cookiebanner.
export function ClarityAnalytics({ projectId }: { projectId: string }) {
  const stats = useCookieConsent()?.stats ?? false
  useEffect(() => {
    if (stats && !started) {
      started = true
      Clarity.init(projectId)
      Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'granted' })
    } else if (!stats && started) {
      // Toestemming ingetrokken: Clarity wist zijn cookies, en de herlaadde pagina laadt het
      // script niet meer.
      Clarity.consent(false)
      window.location.reload()
    }
  }, [projectId, stats])
  return null
}
