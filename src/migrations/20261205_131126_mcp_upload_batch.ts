import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "mcp_upload_batch" varchar;
  CREATE INDEX "media_mcp_upload_batch_idx" ON "media" USING btree ("mcp_upload_batch");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_mcp_upload_batch_idx";
  ALTER TABLE "media" DROP COLUMN "mcp_upload_batch";`)
}
