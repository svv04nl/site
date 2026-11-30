import { getPayload } from 'payload'
import config from '@payload-config'
import type { Contact, MembershipFee } from '@/payload-types'

export type FeeRow = NonNullable<MembershipFee['rows']>[number]

/** The global "Contributie"; null when it cannot be read (e.g. before the migration ran). */
export async function findMembershipFees(): Promise<MembershipFee | null> {
  try {
    const payload = await getPayload({ config })
    return await payload.findGlobal({ slug: 'membership-fees', depth: 0 })
  } catch {
    return null
  }
}

export const feesFor = (fees: MembershipFee | null, target: string | null | undefined): FeeRow[] =>
  (fees?.rows ?? []).filter((row) => row.target === target)

/** Contacts by id, for relationships that came back unpopulated. */
export async function resolveContacts(
  refs: (Contact | number | string | null | undefined)[],
): Promise<Map<string, Contact>> {
  const found = new Map<string, Contact>()
  const missing: (number | string)[] = []
  for (const ref of refs) {
    if (ref && typeof ref === 'object') {
      found.set(String(ref.id), ref)
    } else if (ref !== null && ref !== undefined && ref !== '') {
      missing.push(ref)
    }
  }
  if (missing.length) {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'contacts',
      where: { id: { in: missing } },
      depth: 0,
      limit: missing.length,
      pagination: false,
    })
    docs.forEach((doc) => found.set(String(doc.id), doc))
  }
  return found
}

export const contactId = (ref: Contact | number | string | null | undefined) =>
  ref && typeof ref === 'object' ? String(ref.id) : ref ? String(ref) : null

/** The fees as text lines, for the assistant (the page itself only holds the block). */
export function feesToPlainText(fees: MembershipFee | null): string {
  const rows = fees?.rows ?? []
  if (!rows.length) {
    return ''
  }
  return [
    `Contributie${fees?.season ? ` seizoen ${fees.season}` : ''}:`,
    ...rows.map((row) =>
      [
        row.category,
        row.perKwartaal ? `per kwartaal ${row.perKwartaal}` : '',
        row.perSeizoen ? `per seizoen ${row.perSeizoen}` : '',
      ]
        .filter(Boolean)
        .join(' | '),
    ),
    fees?.note ?? '',
  ]
    .filter(Boolean)
    .join('\n')
}

/** Whether a Lexical document holds a block of this type (at any depth). */
export function hasBlock(content: unknown, blockType: string): boolean {
  const stack: unknown[] = [content]
  while (stack.length) {
    const node = stack.pop() as Record<string, any> | undefined
    if (!node || typeof node !== 'object') {
      continue
    }
    if (node.type === 'block' && node.fields?.blockType === blockType) {
      return true
    }
    const children = node.root?.children ?? node.children
    if (Array.isArray(children)) {
      stack.push(...children)
    }
  }
  return false
}
