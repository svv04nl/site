'use client'

import { useEffect } from 'react'
import Clarity from '@microsoft/clarity'

// Microsoft Clarity (heatmaps en sessie-opnames). WebAnalytics laadt dit alleen in productie.
export function ClarityAnalytics({ projectId }: { projectId: string }) {
  useEffect(() => {
    Clarity.init(projectId)
  }, [projectId])
  return null
}
