import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_membership_fees_rows_target" AS ENUM('jeugd', 'senioren', 'overig');
  CREATE TABLE "membership_fees_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category" varchar NOT NULL,
  	"target" "enum_membership_fees_rows_target" DEFAULT 'jeugd' NOT NULL,
  	"per_kwartaal" varchar,
  	"per_seizoen" varchar
  );
  
  CREATE TABLE "membership_fees" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"season" varchar,
  	"note" varchar DEFAULT 'De contributie wordt per kwartaal automatisch geïncasseerd.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "membership_fees_rows" ADD CONSTRAINT "membership_fees_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."membership_fees"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "membership_fees_rows_order_idx" ON "membership_fees_rows" USING btree ("_order");
  CREATE INDEX "membership_fees_rows_parent_id_idx" ON "membership_fees_rows" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "membership_fees_rows" CASCADE;
  DROP TABLE "membership_fees" CASCADE;
  DROP TYPE "public"."enum_membership_fees_rows_target";`)
}
