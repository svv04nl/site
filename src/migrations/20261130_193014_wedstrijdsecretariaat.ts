import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Contacts get a WhatsApp checkbox (a big WhatsApp button on /contact), and the
 * wedstrijdsecretariaat is added as the second group on the contact page, after Secretariaat.
 * It is the only contact with WhatsApp (a WhatsApp Business account).
 */

const EMAIL = 'wedstrijdsecretaris@svv04.nl'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contacts" ADD COLUMN "whatsapp" boolean DEFAULT false;`)

  const { totalDocs } = await payload.count({
    collection: 'contacts',
    where: { email: { equals: EMAIL } },
    req,
  })
  if (totalDocs > 0) {
    return
  }
  await payload.create({
    collection: 'contacts',
    data: {
      name: 'Harco Elzing',
      roles: [{ title: 'Wedstrijdsecretaris', topic: 'Wedstrijdzaken', slug: 'wedstrijdsecretaris' }],
      email: EMAIL,
      phone: '06-30214051',
      whatsapp: true,
      group: 'Wedstrijdsecretariaat',
      // Secretariaat is 10, the next contact shown on the page comes after it.
      order: 10.5,
      showInContactForm: true,
      showOnContactPage: true,
    },
    req,
  })
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await payload.delete({
    collection: 'contacts',
    where: { email: { equals: EMAIL } },
    req,
  })
  await db.execute(sql`
   ALTER TABLE "contacts" DROP COLUMN "whatsapp";`)
}
