import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Data only: the Bestuur page becomes the organisation page (/vereniging/organisatie, next.config.ts
 * redirects the old address), after the presentatiegids 2026-2027.
 * - Board members get the roles and task areas of the gids' "Organisatiestructuur" (p. 28-29).
 * - Added: the technische commissie as an organogram (p. 19), the werkgroep Next Level TC, and
 *   "Functies en commissies" (the gids' "Wie is wie?", p. 4). Phone numbers only come from contacts.
 * - New contacts (agreed with the club, 5 December 2026): Erwin Reuvers, Gerlof Engberts,
 *   Richard Ridderman, Harry Jalving, and the activiteitencommissie and bedrijventoernooi as
 *   topics in the contact form. Ledenadministratie mails to ledenadministratie@. The
 *   vertrouwenspersoon contact keeps only the role and its address (no name, no phone).
 * Contacts are found by e-mail or name, never by id: ids differ between databases.
 */

type Node = Record<string, any>

const NEW_CONTACTS = [
  { name: 'Erwin Reuvers', roles: [{ title: 'Scheidsrechterscoördinator' }], phone: '06-51500164', group: 'Scheidsrechters' },
  { name: 'Gerlof Engberts', roles: [{ title: 'Club van 50' }], phone: '06-30674860', email: 'clubvan50@svv04.nl', group: 'Club van 50' },
  { name: 'Richard Ridderman', roles: [{ title: 'Hoofd jeugdopleidingen' }], phone: '06-48508736', group: 'Jeugd' },
  { name: 'Harry Jalving', roles: [{ title: 'Kantinebeheer' }], phone: '06-57900505', email: 'kantine@svv04.nl', group: 'Kantine' },
  {
    name: 'Activiteitencommissie',
    roles: [{ title: 'Activiteitencommissie', topic: 'Activiteiten', slug: 'activiteitencommissie' }],
    email: 'activiteitencommissie@svv04.nl',
    group: 'Commissies',
    order: 45,
    showInContactForm: true,
  },
  {
    name: 'Bedrijventoernooi',
    roles: [{ title: 'Organisatie', topic: 'Bedrijventoernooi', slug: 'bedrijventoernooi' }],
    email: 'bedrijventoernooi@svv04.nl',
    group: 'Commissies',
    order: 46,
    showInContactForm: true,
  },
]

const OLD_LEDENADMIN = 'ledenadmin@svv04.nl'
const NEW_LEDENADMIN = 'ledenadministratie@svv04.nl'

const text = (t: string) => ({ mode: 'normal', text: t, type: 'text', style: '', detail: 0, format: 0, version: 1 })
const paragraph = (t: string) => ({ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', children: [text(t)] })
const heading = (tag: string, t: string) => ({ tag, type: 'heading', format: '', indent: 0, version: 1, direction: 'ltr', children: [text(t)] })
let n = 0
const block = (fields: Node) => ({ type: 'block', format: '', version: 2, fields: { id: `organisatie${n++}`, blockName: '', ...fields } })
const node = (title: string, ...names: string[]) => ({ title, names: names.join('\n') })
const area = (h: string | null, ...items: string[]) => ({ ...(h ? { heading: h } : {}), items: items.map((t) => ({ text: t })) })
const textOf = (x: Node): string =>
  (x.children ?? []).map((c: Node) => (typeof c.text === 'string' ? c.text : textOf(c))).join('')

// Old role on the Bestuur page -> role and task areas in the gids.
const BOARD: Record<string, { role: string; areas: Node[] }> = {
  Voorzitter: {
    role: 'Voorzitter',
    areas: [area(null, 'Personeel (betaald en vrijwilligers)', 'Contractenbeheer', 'VOG', 'Activiteitencommissie', 'Club van 50', 'Vertrouwenspersoon', 'Redactie presentatiegids')],
  },
  Secretaris: {
    role: 'Secretaris',
    areas: [area('Secretariaat', 'Wedstrijdsecretariaat', 'Ledensecretariaat', 'Toernooien'), area('Interne communicatie', 'Redactie presentatiegids', 'Webmaster', 'Social media')],
  },
  Penningmeester: {
    role: 'Financieel beheer',
    areas: [
      area('Commissie kantinebeheer', 'Beheerders', 'Barpersoneel', 'Inkoop (kantine)', 'Schoonmaak', 'Kantine administratie', 'Kantine onderhoud'),
      area(null, 'Penningmeester', 'Contributies', 'Sponsorzaken financieel'),
    ],
  },
  Voetbalzaken: {
    role: 'Coördinator voetbalzaken',
    areas: [
      area(null, 'Voorzitter commissie voetbaltechnische zaken'),
      area('Technische voetbalzaken', 'Senioren veld', 'Prestatievoetbal', 'Jeugdvoetbal', 'Technisch jeugdcoördinator', 'Recreatievoetbal', 'Damesvoetbal', 'Scheidsrechters'),
    ],
  },
  'Algemene zaken': {
    role: 'Coördinator algemene zaken',
    areas: [area(null, 'Materialenbeheer'), area('Accommodatiebeheer', 'Gebouwen en terreinen', 'Onderhoudsploeg'), area('Sponsorzaken', 'PR en marketing', 'Acquisitie', 'Relatiebeheer')],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ids: Record<string, number | undefined> = {}
  const find = async (field: 'email' | 'name', value: string) =>
    (await payload.find({ collection: 'contacts', where: { [field]: { equals: value } }, depth: 0, limit: 1, req })).docs[0]

  for (const c of NEW_CONTACTS) {
    const existing = await find('name', c.name)
    const doc =
      existing ??
      (await payload.create({
        collection: 'contacts',
        data: { showInContactForm: false, showOnContactPage: false, ...c },
        req,
      }))
    ids[c.name] = doc.id
  }

  // The vertrouwenspersoon is reached through the role address only: no name, no phone.
  const vertrouwenspersoon = await find('email', 'vertrouwenspersoon@svv04.nl')
  if (vertrouwenspersoon) {
    await payload.update({
      collection: 'contacts',
      id: vertrouwenspersoon.id,
      data: { name: 'Vertrouwenspersoon', phone: null, whatsapp: false },
      req,
    })
  }

  const piet = await find('email', OLD_LEDENADMIN)
  if (piet) {
    await payload.update({ collection: 'contacts', id: piet.id, data: { email: NEW_LEDENADMIN }, req })
  }
  for (const email of ['wedstrijdsecretaris@svv04.nl', NEW_LEDENADMIN, 'materiaalbeheer@svv04.nl', 'vrijwilligerscoordinator@svv04.nl', 'sponsorgroep@svv04.nl']) {
    ids[email] = (await find('email', email))?.id
  }

  const page = (
    await payload.find({
      collection: 'pages',
      where: { and: [{ slug: { equals: 'bestuur' } }, { section: { equals: 'vereniging' } }] },
      depth: 0,
      limit: 1,
      req,
    })
  ).docs[0]
  if (!page) {
    return
  }

  const children: Node[] = (page.content as Node | null)?.root?.children ?? []
  const boardIdx = children.findIndex((c) => c.fields?.blockType === 'boardMembersBlock')
  if (boardIdx === -1) {
    return
  }
  const board = children[boardIdx]
  board.fields.members = (board.fields.members ?? []).map((m: Node) => {
    const gids = BOARD[m.role]
    return gids ? { ...m, role: gids.role, areas: gids.areas } : m
  })
  const h2 = children
    .slice(0, boardIdx)
    .reverse()
    .find((c) => c.type === 'heading')
  if (h2 && textOf(h2) === 'Bestuursleden') {
    h2.children = [text('Bestuur')]
  }

  const unit = (title: string, u: { contact?: number; people?: string[]; email?: string }) => ({
    title,
    people: (u.people ?? []).map((name) => ({ name })),
    ...(u.contact ? { contact: u.contact } : {}),
    ...(u.email ? { email: u.email } : {}),
  })
  // A contact that is missing in this database falls back to just the name.
  const person = (key: string, name: string) => (ids[key] ? { contact: ids[key] } : { people: [name] })

  const added = [
    heading('h2', 'Technische commissie'),
    block({
      blockType: 'orgChartBlock',
      top: node('Bestuurslid voetbalzaken', 'Jeroen Klingenberg'),
      middle: node('Hoofd jeugdopleidingen', 'Richard Ridderman'),
      columns: [
        { label: 'Senioren', nodes: [node('Selectie', 'Mark Heijnen'), node('Overige senioren', 'Erik Slomp')] },
        { label: 'Jeugd', nodes: [node('O17 t/m O19', 'André Pat'), node('O13 t/m O15', 'Sam Ridderman'), node("Puppy's t/m O12", 'Anne de Jonge', 'Dennis Gommer')] },
      ],
    }),
    heading('h3', 'Werkgroep Next Level TC'),
    paragraph('Eens per acht weken komt de werkgroep samen met de TC en het hoofd jeugdopleidingen bij elkaar om de lopende zaken en de voortgang te bespreken.'),
    block({
      blockType: 'teamDirectoryBlock',
      units: [
        unit('Voorzitter Next Level TC', { people: ['Gerrit Kerkdijk'] }),
        unit('Denktank', { people: ['Jeroen Broens', 'Hans van Herk', 'Michel Kerkdijk', 'Hielke Jan Meppelink', 'Harrie Kocks', 'Robin Jalving'] }),
      ],
    }),
    heading('h2', 'Functies en commissies'),
    block({
      blockType: 'teamDirectoryBlock',
      units: [
        unit('Algemeen coördinator', { people: ['Roelof Rotmensen'] }),
        unit('Wedstrijdsecretaris', person('wedstrijdsecretaris@svv04.nl', 'Harko Elzing')),
        unit('Ledenadministratie', person(NEW_LEDENADMIN, 'Piet Withagen')),
        unit('Materiaalbeheer', person('materiaalbeheer@svv04.nl', 'Nico Hidding')),
        unit('Vrijwilligerscoördinator', person('vrijwilligerscoordinator@svv04.nl', 'Alinda Steffens')),
        unit('Hoofd jeugdopleidingen', person('Richard Ridderman', 'Richard Ridderman')),
        unit('Scheidsrechterscoördinator', person('Erwin Reuvers', 'Erwin Reuvers')),
        unit('Vertrouwenspersoon', { email: 'vertrouwenspersoon@svv04.nl' }),
        unit('Club van 50', person('Gerlof Engberts', 'Gerlof Engberts')),
        unit('Consul', { people: ['Harrie Kocks', 'Herman Klaassen', 'Hans van Herk'] }),
        unit('Kantinebeheer', person('Harry Jalving', 'Harry Jalving')),
        ids['sponsorgroep@svv04.nl']
          ? { title: 'Sponsorcommissie', people: [{ name: 'Ron Bunskoek', note: 'secretaris' }], contact: ids['sponsorgroep@svv04.nl'] }
          : { title: 'Sponsorcommissie', people: [{ name: 'Ron Bunskoek', note: 'secretaris' }] },
        unit('Website', { people: ['Erwin Steffens'], email: 'webmaster@svv04.nl' }),
      ],
    }),
  ]
  children.splice(boardIdx + 1, 0, ...added)

  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { title: 'Organisatie', slug: 'organisatie', content: page.content } as any,
    req,
  })
}

// The page gets its old name, address and section heading back and loses the added sections;
// the board members keep the roles of the gids. The new contacts are removed. The
// vertrouwenspersoon's name and phone number are deliberately not restored.
export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const page = (
    await payload.find({ collection: 'pages', where: { slug: { equals: 'organisatie' } }, depth: 0, limit: 1, req })
  ).docs[0]
  if (page) {
    const children: Node[] = (page.content as Node).root.children
    const start = children.findIndex((c) => c.type === 'heading' && textOf(c) === 'Technische commissie')
    const end = children.findIndex((c, i) => i > start && c.fields?.blockType === 'teamDirectoryBlock' && c.fields.units?.some((u: Node) => u.title === 'Website'))
    if (start !== -1 && end !== -1) {
      children.splice(start, end - start + 1)
    }
    const h2 = children.find((c) => c.type === 'heading' && textOf(c) === 'Bestuur')
    if (h2) {
      h2.children = [text('Bestuursleden')]
    }
    await payload.update({ collection: 'pages', id: page.id, data: { title: 'Bestuur', slug: 'bestuur', content: page.content } as any, req })
  }
  await payload.delete({ collection: 'contacts', where: { name: { in: NEW_CONTACTS.map((c) => c.name) } }, req })
  await payload.update({ collection: 'contacts', where: { email: { equals: NEW_LEDENADMIN } }, data: { email: OLD_LEDENADMIN }, req })
}
