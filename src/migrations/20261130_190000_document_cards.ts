import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only: the old documentDownloadBlock is gone. Every run of consecutive download blocks in a richText becomes one
 * documentCardsBlock without a title (the page keeps its own heading above it), one card per file. The kind comes from
 * the title; the old description is dropped, the card shows the file type and size itself.
 * Lexical stores blocks inside the JSON, so this walks every jsonb column that still mentions the old block.
 */
type Node = { type?: string; children?: Node[]; fields?: Record<string, any>; [key: string]: unknown }

const KINDS: [RegExp, string][] = [
  [/statuten/i, 'statutes'],
  [/reglement/i, 'regulations'],
  [/gedragscode/i, 'conduct'],
  [/privacy/i, 'privacy'],
  [/beleid|rookvrij|vrijwilligersplan/i, 'policy'],
  [/spelers/i, 'player'],
]
const kindOf = (title = '') => KINDS.find(([re]) => re.test(title))?.[1] ?? 'document'

const id = () => Math.random().toString(36).slice(2, 12)
const isDownload = (n: Node) => n.type === 'block' && n.fields?.blockType === 'documentDownloadBlock'
const fileId = (file: unknown) => (file && typeof file === 'object' ? (file as { id: number }).id : file)

function toCards(node: Node): Node {
  if (!node.children) return node
  const children: Node[] = []
  for (const child of node.children.map(toCards)) {
    const last = children[children.length - 1]
    if (!isDownload(child)) {
      children.push(child)
      continue
    }
    const row = { id: id(), title: child.fields!.title, kind: kindOf(child.fields!.title), file: fileId(child.fields!.file) }
    if (last?.type === 'block' && last.fields?.blockType === 'documentCardsBlock' && last.fields.migrated) {
      last.fields.rows.push(row)
    } else {
      children.push({ type: 'block', format: '', version: 2, fields: { id: id(), blockName: '', blockType: 'documentCardsBlock', migrated: true, rows: [row] } })
    }
  }
  for (const c of children) if (c.fields?.migrated) delete c.fields.migrated
  return { ...node, children }
}

// Back to one download block per card, only for untitled card blocks made of files (what `up` produces).
function toDownloads(node: Node): Node {
  if (!node.children) return node
  return {
    ...node,
    children: node.children.map(toDownloads).flatMap((c) =>
      c.type === 'block' && c.fields?.blockType === 'documentCardsBlock' && !c.fields.title && c.fields.rows?.every((r: any) => r.file)
        ? c.fields.rows.map((r: any) => ({
            type: 'block',
            format: '',
            version: 2,
            fields: { id: id(), blockName: '', blockType: 'documentDownloadBlock', title: r.title, file: fileId(r.file) },
          }))
        : [c],
    ),
  }
}

async function transform(db: MigrateUpArgs['db'], needle: string, fn: (n: Node) => Node) {
  const { rows: columns } = await db.execute(sql`
    SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND data_type = 'jsonb'`)
  for (const { table_name, column_name } of columns as { table_name: string; column_name: string }[]) {
    const table = sql.identifier(table_name)
    const column = sql.identifier(column_name)
    const { rows } = await db.execute(sql`SELECT "id", ${column} AS "value" FROM ${table} WHERE ${column}::text LIKE ${`%${needle}%`}`)
    for (const row of rows as { id: number | string; value: { root: Node } }[]) {
      const value = { ...row.value, root: fn(row.value.root) }
      await db.execute(sql`UPDATE ${table} SET ${column} = ${JSON.stringify(value)}::jsonb WHERE "id" = ${row.id}`)
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await transform(db, 'documentDownloadBlock', toCards)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await transform(db, 'documentCardsBlock', toDownloads)
}
