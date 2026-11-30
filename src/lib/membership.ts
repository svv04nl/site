import { getPayload } from 'payload'
import config from '@payload-config'
import type { Contact } from '@/payload-types'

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
