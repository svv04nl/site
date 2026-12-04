import { getPayload } from 'payload'
import config from '@payload-config'
import React from 'react'
import Link from 'next/link'
import { SetBreadcrumb } from '@/components/BreadcrumbContext'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { DAY_LABELS, sortTrainings, timeRange } from '@/lib/trainings'

export const metadata = { title: "SVV'04 - Trainingstijden" }

// All training times per team, from the teams in the CMS (Teams.trainings): seniors first, then
// youth, each team as a card with its days, times and fields.
export default async function TrainingTimesPage() {
  const payload = await getPayload({ config })
  const { docs: teams } = await payload.find({
    collection: 'teams',
    where: { 'trainings.day': { exists: true } },
    sort: 'order',
    limit: 200,
    depth: 0,
    select: { name: true, slug: true, type: true, trainings: true },
  })

  const withTimes = teams
    .map((team) => ({ ...team, trainings: sortTrainings(team.trainings ?? []) }))
    .filter((team) => team.trainings.length > 0)
  const groups = [
    { title: 'Senioren', teams: withTimes.filter((t) => t.type === 'senior') },
    { title: 'Jeugd', teams: withTimes.filter((t) => t.type === 'youth') },
    { title: 'Overig', teams: withTimes.filter((t) => t.type !== 'senior' && t.type !== 'youth') },
  ].filter((g) => g.teams.length > 0)

  return (
    <main className="page">
      <SetBreadcrumb
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Teams', href: '/teams' },
          { label: 'Trainingstijden' },
        ]}
      />
      <div className="page-inner">
        <SectionHeader as="h1" title="Trainingstijden" />
        <p className="training-times__intro">
          De vaste trainingen van dit seizoen. Bij afgelastingen hoor je het van je trainer of in de
          groepsapp van je team.
        </p>
        <figure className="training-times__map">
          <img
            src="/images/trainingsvelden.webp"
            alt="Luchtfoto van het sportpark met trainingsveld 1 tot en met 4. Velden 1, 2 en 3 hebben een A- en een B-helft. Onderaan staan de kantine en de kleedkamers."
            width={2000}
            height={1988}
          />
        </figure>

        {groups.length === 0 ? (
          <p className="training-times__empty">De trainingstijden staan er nog niet in.</p>
        ) : (
          groups.map((group) => (
            <section key={group.title} className="training-times__group">
              <h2 className="training-times__group-title">{group.title}</h2>
              <div className="training-times">
                {group.teams.map((team) => (
                  <section key={team.slug} className="training-times__team-card card">
                    <h3 className="training-times__team-name">
                      <Link href={`/teams/${team.slug}`}>{team.name}</Link>
                    </h3>
                    <ul className="training-times__list">
                      {team.trainings.map((t, i) => (
                        <li key={t.id ?? i} className="training-times__row">
                          <span className="training-times__day-name">{DAY_LABELS[t.day]}</span>
                          <span className="training-times__time">{timeRange(t)}</span>
                          {(t.field || t.group) && (
                            <span className="training-times__field">
                              {[t.field, t.group && `samen met ${t.group.toLowerCase()}`]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  )
}
