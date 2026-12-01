import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

/** Data only: the ledenadministratie no longer has its own block in the contact page column. It stays in the contact form. */

const where = { email: { equals: 'ledenadmin@svv04.nl' } }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await payload.update({ collection: 'contacts', where, data: { showOnContactPage: false }, req })
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.update({ collection: 'contacts', where, data: { showOnContactPage: true }, req })
}
