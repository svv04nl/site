import type { Metadata } from 'next'
import { SectionHeader } from '@/components/ui/SectionHeader'
import UploadForm from '@/components/UploadForm'
import { verifyUploadToken } from '@/lib/mcp/uploads'

export const metadata: Metadata = {
  title: "SVV'04 - Afbeeldingen uploaden",
  robots: { index: false, follow: false },
}

export default async function UploadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const data = await verifyUploadToken(token)

  return (
    <main className="page">
      <SectionHeader as="h1" title="Afbeeldingen uploaden" />
      {data ? (
        <>
          {data.p && <p className="contact-intro">{data.p}</p>}
          <p className="upload-expiry">
            Deze link is geldig tot{' '}
            {new Date(data.e).toLocaleTimeString('nl-NL', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Europe/Amsterdam',
            })}{' '}
            uur. Zeg tegen Claude dat je klaar bent als de afbeeldingen erop staan.
          </p>
          <UploadForm token={token} />
        </>
      ) : (
        <p className="contact-intro">
          Deze uploadlink is ongeldig of verlopen. Vraag Claude om een nieuwe link.
        </p>
      )}
    </main>
  )
}
