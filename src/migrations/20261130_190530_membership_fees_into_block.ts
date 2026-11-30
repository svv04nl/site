import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The fees move from the global "Contributie" (membership-fees) into the lidmaatschap block:
 * every group gets the rows of its old `target`, the block gets the season and the note. Then the
 * global's tables go. Nothing else reads the global any more.
 */

type Node = Record<string, any>
type FeeRow = { category: string; target: string; per_kwartaal: string | null; per_seizoen: string | null }

// Block and array row ids are 24-char hex strings, like the ones Payload generates.
const rowId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24)

// The order of the groups #72 created; `down` uses it to give each group's fees a target again.
const TARGETS = ['jeugd', 'senioren', 'overig']

/** Every membershipBlock node in a Lexical document. */
function membershipBlocks(content: unknown): Node[] {
  const out: Node[] = []
  const stack: unknown[] = [content]
  while (stack.length) {
    const node = stack.pop() as Node | undefined
    if (!node || typeof node !== 'object') {
      continue
    }
    if (node.type === 'block' && node.fields?.blockType === 'membershipBlock') {
      out.push(node)
    }
    const children = node.root?.children ?? node.children
    if (Array.isArray(children)) {
      stack.push(...children)
    }
  }
  return out
}

async function pagesWithBlock(db: MigrateUpArgs['db']) {
  const { rows } = await db.execute(
    sql`SELECT "id", "content" FROM "pages" WHERE "content"::text LIKE '%"membershipBlock"%';`,
  )
  return rows as { id: number; content: Node }[]
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const { rows: tables } = await db.execute(sql`SELECT to_regclass('public.membership_fees') AS t;`)
  if ((tables[0] as { t: string | null }).t) {
    const { rows: globals } = await db.execute(
      sql`SELECT "id", "season", "note" FROM "membership_fees" ORDER BY "id" LIMIT 1;`,
    )
    const global = globals[0] as { id: number; season: string | null; note: string | null } | undefined
    const { rows } = global
      ? await db.execute(sql`
          SELECT "category", "target", "per_kwartaal", "per_seizoen" FROM "membership_fees_rows"
          WHERE "_parent_id" = ${global.id} ORDER BY "_order";`)
      : { rows: [] }
    const fees = rows as FeeRow[]

    for (const page of await pagesWithBlock(db)) {
      for (const block of membershipBlocks(page.content)) {
        const fields = block.fields
        fields.season = global?.season ?? null
        fields.feesNote = global?.note ?? null
        for (const group of (fields.groups ?? []) as Node[]) {
          group.fees = fees
            .filter((row) => row.target === group.target)
            .map((row) => ({
              id: rowId(),
              category: row.category,
              perKwartaal: row.per_kwartaal,
              perSeizoen: row.per_seizoen,
            }))
          delete group.target
        }
      }
      await db.execute(sql`
        UPDATE "pages" SET "content" = ${JSON.stringify(page.content)}::jsonb, "updated_at" = now()
        WHERE "id" = ${page.id};`)
    }
  }

  await db.execute(sql`
   DROP TABLE IF EXISTS "membership_fees_rows" CASCADE;
  DROP TABLE IF EXISTS "membership_fees" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_membership_fees_rows_target";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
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

  const pages = await pagesWithBlock(db)
  const block = pages.flatMap((page) => membershipBlocks(page.content))[0]
  if (!block) {
    return
  }
  const { rows } = await db.execute(sql`
    INSERT INTO "membership_fees" ("season", "note", "updated_at", "created_at")
    VALUES (${block.fields.season ?? null}, ${block.fields.feesNote ?? null}, now(), now())
    RETURNING "id";`)
  const globalId = (rows[0] as { id: number }).id
  let order = 1
  for (const page of pages) {
    for (const node of membershipBlocks(page.content)) {
      const groups = (node.fields.groups ?? []) as Node[]
      for (const [i, group] of groups.entries()) {
        const target = TARGETS[i] ?? 'overig'
        if (node === block) {
          for (const row of (group.fees ?? []) as Node[]) {
            await db.execute(sql`
              INSERT INTO "membership_fees_rows"
                ("_order", "_parent_id", "id", "category", "target", "per_kwartaal", "per_seizoen")
              VALUES (${order++}, ${globalId}, ${rowId()}, ${row.category}, ${target}::"enum_membership_fees_rows_target",
                ${row.perKwartaal ?? null}, ${row.perSeizoen ?? null});`)
          }
        }
        group.target = target
        delete group.fees
      }
      delete node.fields.season
      delete node.fields.feesNote
    }
    await db.execute(sql`
      UPDATE "pages" SET "content" = ${JSON.stringify(page.content)}::jsonb, "updated_at" = now()
      WHERE "id" = ${page.id};`)
  }
}
