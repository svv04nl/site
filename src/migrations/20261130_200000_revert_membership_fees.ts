import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Undoes 20261130_170000_membership_fees and 20261130_171000_lidmaatschap_page (PR #72, reverted).
 * Those already ran on production, so their files are gone but their effect is not: put the old
 * lidmaatschap text back from payload_kv and drop the global. Safe where they never ran.
 */
const BACKUP_KEY = 'backup:pages/lidmaatschap/content/20261130'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "pages" SET "content" = kv."data", "updated_at" = now()
    FROM "payload_kv" kv
    WHERE "pages"."slug" = 'lidmaatschap' AND "pages"."section" = 'vereniging' AND kv."key" = ${BACKUP_KEY};`)
  await db.execute(sql`DELETE FROM "payload_kv" WHERE "key" = ${BACKUP_KEY};`)
  await db.execute(sql`
    DROP TABLE IF EXISTS "membership_fees_rows" CASCADE;
    DROP TABLE IF EXISTS "membership_fees" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_membership_fees_rows_target";`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Nothing to restore: the code for the global and the block is gone.
}
