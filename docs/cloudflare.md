# Hosting op Cloudflare Workers

De site draait als één Cloudflare Worker (`site`, account **SVV04**), gebouwd met
[OpenNext](https://opennext.js.org/cloudflare). Neon is de database. Er hangt niets meer aan Vercel.

## Opbouw

| Onderdeel     | Waar                                        | Wat                                                          |
| ------------- | ------------------------------------------- | ------------------------------------------------------------ |
| Worker        | `wrangler.jsonc`, `worker.ts`               | De Next-app van OpenNext plus de Cron Triggers               |
| Build         | `open-next.config.ts`, `pnpm cf:build`      | `next build --webpack` en daarna de OpenNext-bundel          |
| Database      | binding `HYPERDRIVE`                        | Connection pool naar de productiebranch van Neon             |
| Media         | R2-bucket `svv04-media`, binding `MEDIA`    | Uploads van Payload, geserveerd via `/media/<bestand>`       |
| Beeldformaten | binding `IMAGES`, `/api/img/<formaat>/<id>` | Vervangt sharp (zie `src/lib/media-sizes.ts`)                |
| Next-cache    | R2-bucket `svv04-opennext-cache`            | fetch-revalidate en `revalidatePath`                         |
| Botcontrole   | Turnstile                                   | Formulieren, chat en donaties (`src/lib/turnstile.ts`)       |
| Analytics     | Cloudflare Web Analytics                    | Bezoeken en Core Web Vitals, zonder cookies                  |
| Assistent     | binding `AI`, AI Gateway `svv04`            | Claude Haiku 5.5 via Unified Billing (`src/lib/ai/agent.ts`) |
| Omgeving      | var `SITE_ENV`                              | `production` of `preview` (`src/lib/site-env.ts`)            |
| Crons         | `triggers.crons`                            | 04:00 UTC sync-staff, 04:30 UTC reconcile-donations          |
| CI/CD         | `.github/workflows/`                        | `deploy.yml` (main), `preview.yml` (PR's)                    |

Adressen: productie op `svv04.nl` (en `site.svv04.workers.dev`), previews op
`<branch-slug>.preview.svv04.nl` (en `<branch-slug>-site.svv04.workers.dev`). `preview.svv04.nl`
is een custom domain alleen voor Previews (`previews_enabled`, `enabled: false` in
`wrangler.jsonc`); Cloudflare maakt het wildcard-record en -certificaat zelf aan. Daar zet
Cloudflare geen `X-Robots-Tag: noindex` zoals op workers.dev, dus doet `src/proxy.ts` dat.

**Media zijn gedeeld.** Lokaal (`next dev`, `wrangler dev`), previews en productie gebruiken
dezelfde bucket `svv04-media` (de binding staat op `remote: true`). Een bestand dat je lokaal of
in een preview verwijdert, is ook op productie weg.

## Setup (staat al)

### Cloudflare

- **Workers Paid** ($5 per maand, gedeeld met de ZOD-site op hetzelfde account). Het gratis plan
  geeft 10 ms CPU per request; dat is te weinig voor Payload.
- **Hyperdrive** `svv04-neon` naar de productiebranch van Neon, via de verbinding **zonder**
  pooler (Hyperdrive pooled zelf).
- **R2**: `svv04-media` (media) en `svv04-opennext-cache` (cache van Next).
- **Turnstile**-widget (modus _Invisible_) voor `svv04.nl`, `www.svv04.nl` en `svv04.workers.dev`.
- **Web Analytics** voor `svv04.nl`.
- **AI Gateway** `svv04`: Authenticated Gateway aan, tegoed via Unified Billing (alleen met een
  creditcard; 5% over het opgeladen bedrag), spend limit en rate limit. Voor lokaal testen
  buiten de Worker: een API-token met _Workers AI Read_ als `CLOUDFLARE_AI_API_TOKEN` in
  `.env.local`, met `CLOUDFLARE_ACCOUNT_ID`.

### Secrets van de Worker

Zetten of wijzigen met `pnpm wrangler secret put <NAAM>`.

| Secret                 | Waarvoor                                                        |
| ---------------------- | --------------------------------------------------------------- |
| `PAYLOAD_SECRET`       | Payload (en het token van de toegangscode)                      |
| `DATABASE_URL`         | Alleen als terugvaloptie; normaal gebruikt de Worker Hyperdrive |
| `RESEND_API_KEY`       | E-mail                                                          |
| `MOLLIE_API_KEY`       | Tribune-donaties                                                |
| `CRON_SECRET`          | De crons                                                        |
| `TURNSTILE_SECRET_KEY` | Botcontrole                                                     |
| `AI_ASSISTANT_ENABLED` | `true` of `false`                                               |
| `SITE_ACCESS_CODE`     | Toegangscode voor `/tribune` en `/api/donatie` (Mollie)         |
| `WHATSAPP_INVITE_URL`  | Uitnodigingslink van de WhatsApp-community (nooit op de site)   |
| `AUTH0_CLIENT_SECRET`  | Auth0-login voor beheer en MCP (zonder: alleen wachtwoord)      |

`AUTH0_DOMAIN` en `AUTH0_CLIENT_ID` staan als gewone `vars` in `wrangler.jsonc`.

### GitHub

Environments `Production` en `Preview`.

**Variables** (repo-niveau): `CLOUDFLARE_ACCOUNT_ID`, `NEON_PROJECT_ID`,
`NEXT_PUBLIC_CLUBDATA_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`,
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_CF_BEACON_TOKEN`, `NEXT_PUBLIC_CLARITY_PROJECT_ID`,
`AI_ASSISTANT_ENABLED`.

**Secrets**:

| Secret                                  | `Production` | `Preview`                 |
| --------------------------------------- | ------------ | ------------------------- |
| `CLOUDFLARE_API_TOKEN`                  | ✓            | ✓                         |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | productie    | (komt van de Neon-branch) |
| `PAYLOAD_SECRET`                        | productie    | preview-waarde            |
| `RESEND_API_KEY`                        | ✓            | ✓                         |
| `CRON_SECRET`                           |              | ✓                         |
| `MOLLIE_API_KEY`                        |              | **test**-sleutel          |
| `AUTH0_CLIENT_SECRET`                   |              | ✓                         |
| `NEON_API_KEY` (repo, Neon-koppeling)   | ✓            | ✓                         |

Op `main` zijn geen checks verplicht; een PR is wel verplicht, en alleen squash-merges.

## DNS bij Cloudflare

Sinds 16 november 2026 staat de zone `svv04.nl` bij Cloudflare (account SVV04, nameservers
`mimi` en `renan.ns.cloudflare.com`); daarvoor bij Oxilion. De registratie blijft bij
Registrar.eu (via Oxilion). De oude site draait nog op `svv04.nl` en `www`, nu achter de proxy; de
nieuwe site staat op `preview.svv04.nl` (custom domain in `wrangler.jsonc`). SSL/TLS staat op
_Full (strict)_: de oude server heeft een eigen Let's Encrypt-certificaat, met _Flexible_ ontstaat
een redirect-lus.

| Naam           | Type  | Waarde                                                                            | Proxy    |
| -------------- | ----- | --------------------------------------------------------------------------------- | -------- |
| `svv04.nl`     | A     | `46.19.218.203` (oude site bij Oxilion)                                           | aan      |
| `svv04.nl`     | AAAA  | `2a00:d10:1141:5::203`                                                            | aan      |
| `www`          | A     | `46.19.218.203`                                                                   | aan      |
| `www`          | AAAA  | `2a00:d10:1141:5::203`                                                            | aan      |
| `*`            | CNAME | `svv04.nl`                                                                        | aan      |
| `svv04.nl`     | MX 5  | `svv04-nl.mail.protection.outlook.com` (Microsoft 365)                            | DNS only |
| `svv04.nl`     | TXT   | `MS=ms26732109`                                                                   | DNS only |
| `svv04.nl`     | TXT   | `v=spf1 a mx include:spf.mail-scanner.eu include:spf.protection.outlook.com ~all` | DNS only |
| `autodiscover` | CNAME | `autodiscover.outlook.com` (Outlook)                                              | DNS only |
| `mail`         | A     | `46.19.218.203` (mailserver van Plesk, IMAP/SMTP)                                 | DNS only |

- **DNSSEC** staat uit. Oxilion kon het DS-record niet los weghalen; het verviel bij SIDN in
  dezelfde publicatie als de nieuwe nameservers. Aanzetten kan in Cloudflare (_DNS → Settings_),
  met het nieuwe DS-record via Oxilion.
- Er zijn **geen DKIM-, DMARC- of Resend-records**; `selector1._domainkey`, `_dmarc` en
  `resend._domainkey` vallen op de wildcard. Mail van `noreply@svv04.nl` via Resend heeft het
  domein geverifieerd nodig (records uit het Resend-dashboard).
- Het API-token van GitHub Actions (`CLOUDFLARE_API_TOKEN`) heeft _Zone → Workers Routes → Edit_
  voor `svv04.nl` nodig, anders faalt de deploy op het custom domain.

## Live gaan

`svv04.nl` en `www` staan als _Custom Domain_ in `wrangler.jsonc`. Een custom
domain lukt alleen als de hostnaam geen ander DNS-record heeft, dus in deze volgorde:

1. Zet een expliciet record naar de oude server (`46.19.218.203`, DNS only) voor elke subhost
   die nog op de oude server moet blijven, zoals `webmail`. De wildcard `*` wijst naar
   `svv04.nl` en komt na de overstap bij de Worker uit. `mail` heeft al een eigen record.
2. Verwijder de A- en AAAA-records van `svv04.nl` en `www`.
3. Merge de PR met de nieuwe routes; de deploy koppelt de domeinen aan de Worker.
4. Controleer: Turnstile-sitekey en Google Maps-key staan open voor `svv04.nl`; het
   contactformulier en de assistent werken.
5. Zet de app (`../app`, `AppConfig.swift`) op `https://svv04.nl`.

`preview.svv04.nl` serveert de site niet meer; de hostnaam is nu van de PR-previews.
Oude adressen onder `/web2022` werken niet meer.

De toegangscode (`SITE_ACCESS_CODE`) geldt alleen voor de tribune-actie: `/tribune` en het
starten van een betaling op `/api/donatie`. De Mollie-webhook en de cron blijven open. Zolang de
code staat, verdwijnt de tribune-link uit de app. Open je de actie, dan haal je de code weg met
`pnpm wrangler secret delete SITE_ACCESS_CODE` en zet je de live Mollie-sleutel.

## Lokaal testen

```sh
pnpm cf:build
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="<dev DATABASE_URL>" \
  pnpm wrangler dev --env-file .env.local
```

Een cron lokaal aanroepen:

```sh
curl -X POST "http://localhost:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=site" \
  -H 'content-type: application/json' -d '{"cron":"30 4 * * *"}'
```
