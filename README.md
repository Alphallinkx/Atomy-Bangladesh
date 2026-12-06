# Atomy Bangladesh pre-launch

A bilingual Next.js campaign site with an interest form, Neon Postgres storage, a bilingual content manager, Namecheap Private Email, and optional conversion tracking.

## Local setup

Use the patched Node.js 24 release pinned in `.nvmrc`.

```sh
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

Open [English](http://localhost:3000/en) or [বাংলা](http://localhost:3000/bn). The root URL remembers the selected language. With `DEV_PREVIEW=1`, the form accepts valid test submissions and checks duplicates in process memory. Restarting the development server clears those registrations. Production builds always use the configured services.

### Run the admin panel locally

Set `ADMIN_ENABLED=true` and a strong `ADMIN_PASSWORD` in `.env.local`, then run `npm run dev:local` and open [the local admin panel](http://localhost:3000/admin). Sign in as `admin`. The launcher applies the schema to a local Postgres database in `.local-data/postgres`. Edits, uploaded images, and test registrations persist across restarts. The launcher binds to loopback and skips email and conversion delivery. Use the regular production configuration below to connect Neon and Namecheap.

## Where intake emails appear

- In local preview mode, the form accepts test submissions in memory. Open the [admin email preview](http://localhost:3001/preview/admin-registration) after running `npm run email:dev` to view an example with sample data.
- With live services configured, each new registration is emailed to `ahmadmanan404@gmail.com` by default. Set `ADMIN_EMAIL` to override the recipient list. Open **Leads → View** in `/admin` to see the saved submission and its delivery status. If a visitor supplied an email address, they also receive a confirmation in their selected language.
- To test live delivery locally, configure the services below and set `DEV_PREVIEW=0`.

## Production configuration

| Variables                                                                                         | Setup                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`, `CONTACT_EMAIL`                                                                       | Set the HTTPS campaign origin and a monitored campaign email address. The origin supplies canonical URLs and the default Turnstile hostname.                                                                                                  |
| `WHATSAPP_CONTACT`                                                                                | Set the international support number or paste the WhatsApp Business `https://wa.me/message/…` link to open a direct chat from the floating button.                                                                                            |
| `DATABASE_URL`                                                                                    | Create a Neon Postgres database and apply [database/schema.sql](database/schema.sql) in the Neon SQL Editor or with `psql "$DATABASE_URL" -f database/schema.sql`. A lead and its delivery jobs are inserted in one atomic statement.         |
| `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL`, `ADMIN_EMAIL` | Configure Namecheap Private Email as shown below.                                                                                                                                                                                             |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`                   | Create an Invisible Turnstile widget, authorize each deployment hostname and configure the matching keys. Set any additional permitted hostname in the comma-separated allowlist, including the primary hostname when overriding the default. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`                           | Use the Upstash Redis REST credentials and a long random salt. The registration action allows five requests per network identifier in a rolling ten-minute window.                                                                            |
| `CRON_SECRET`                                                                                     | Set a random secret so scheduled Vercel requests can authenticate to the pending delivery worker.                                                                                                                                             |
| `META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `META_TEST_EVENT_CODE`                  | Set the matching Meta Pixel ID and Conversions API token. The Graph API version can be changed independently. Use a test event code in staging and clear it for production.                                                                   |
| `GA4_ID`                                                                                          | Set the GA4 measurement ID for the optional browser conversion.                                                                                                                                                                               |
| `LAUNCH_DATE`                                                                                     | Optional ISO 8601 timestamp with an explicit offset, such as `2027-01-15T10:00:00+06:00`. A blank value hides the countdown and uses the pending-date FAQ answer.                                                                             |
<<<<<<< HEAD
| `ADMIN_ENABLED`                                                                                   | Seed the database-backed admin account and set `ADMIN_ENABLED=true` to expose `/atomyadmin` over HTTPS. Sign in as `admin` with the original password.                                                                                        |
=======
| `ADMIN_ENABLED`, `ADMIN_PASSWORD_HASH`                                                            | Set `ADMIN_ENABLED=true` and provide the Argon2id verifier for the admin password to expose `/admin` over HTTPS. Sign in as `admin` with the original password.                                                                               |
>>>>>>> parent of c372b7e (before production commit)

### Namecheap Private Email

1. Enable third-party client access for the sending mailbox and create an application password in Namecheap Private Email.
2. Set `EMAIL_PROVIDER=namecheap`, `SMTP_HOST=mail.privateemail.com`, `SMTP_PORT=465`, `SMTP_USER` to the full mailbox address, and `SMTP_PASS` to its application password. Port `587` also works with required STARTTLS. [Namecheap Private Email settings](https://www.namecheap.com/support/knowledgebase/article.aspx/1179/2175/general-private-email-configuration-for-mail-clients-and-mobile-devices/)
3. Set `ADMIN_EMAIL=ahmadmanan404@gmail.com`. Leave `FROM_EMAIL` blank to send from the authenticated mailbox, or use the same mailbox with a display name. Set `CONTACT_EMAIL` to the address that should receive replies to visitor confirmations.
4. Submit a staging registration to confirm that the lead appears in admin, the notification arrives in Gmail, and an optional confirmation arrives in the visitor inbox.

Existing Resend installations can set `EMAIL_PROVIDER=resend` with `RESEND_API_KEY` and a verified `FROM_EMAIL`.

### Admin panel

<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
Import the schema for your database and [provision the admin account](docs/DEPLOYMENT.md#provision-or-reset-the-admin-account), then set `ADMIN_ENABLED=true`. Sign in at `/atomyadmin` with username `admin` and the original password.
=======
Apply the current [database schema](database/schema.sql) to the existing Neon database, then set `ADMIN_ENABLED=true`. Set `ADMIN_PASSWORD_HASH` to the generated verifier. Sign in at `/atomyadmin` with username `admin` and the original password.
>>>>>>> parent of 71cba3a (commit)
=======
Apply the current [database schema](database/schema.sql) to the existing Neon database, then set `ADMIN_ENABLED=true`. Set `ADMIN_PASSWORD_HASH` to the generated verifier. Sign in at `/atomyadmin` with username `admin` and the original password.
>>>>>>> parent of 71cba3a (commit)
=======
Apply the current [database schema](database/schema.sql) to the existing Neon database, then set `ADMIN_ENABLED=true`. Hosted deployments require `ADMIN_PASSWORD_HASH`, while local preview uses `ADMIN_PASSWORD`. Sign in at `/admin` with username `admin` and the original password. Leave `DEV_PREVIEW=0` when testing real lead storage.
>>>>>>> parent of c372b7e (before production commit)

- **Content** edits English and Bangla copy independently, including landing page sections, FAQ, form labels, privacy copy, and confirmation emails. A blank override restores the bundled text. In **Site images**, select reusable images for the logo, hero, cards, globe, and favicon.
- **SEO Center** edits metadata for the home and privacy pages in each language, including canonical URLs, robots directives, social previews, and custom named tags.
- **Media** uploads JPG, PNG, WebP, AVIF, or GIF files up to 3 MB, stores them as WebP, and lets you edit their names and alternative text. Animated images use the first frame. An image can be selected for multiple slots and must be unassigned before deletion.
- **Leads** lists submissions with search, CSV export, and a **View** action that shows submission details and delivery status.

### Vercel deployment

1. Import this project as a Next.js app and add the environment variables to the intended Preview and Production environments. Use separate data stores and recipients for staging when possible.
2. Point the campaign domain to Vercel, set `SITE_URL`, and add the hostname to Turnstile. Redeploy after changing environment variables. Content, SEO, and media edits take effect when saved.
3. Upload approved campaign imagery through **Media** and assign it under **Content → Site images**. Set `CONTACT_EMAIL` and verify the campaign privacy copy.
4. Deploy and run the checklist below. The included Vercel cron is daily for compatibility with Hobby deployments. For a production plan supporting higher frequency, use `*/5 * * * *` to shorten recovery time for failed delivery jobs. [Vercel cron jobs](https://vercel.com/docs/schedules/cron-jobs)

The server schedules delivery immediately after a successful database write. Install the current schema before deploying, including on existing databases. The retry worker picks up pending email jobs. In **Leads → View**, **Sent** means the SMTP server or Resend accepted the message. Verify final delivery in the destination inbox and check the sending mailbox for any bounce messages.

Optional tracking requires a separate opt-in. Meta Pixel and Conversions API share the same event ID and event name. GA4 fires `generate_lead` in the browser. Marketing metadata uses an allowlist of UTM keys and `fbclid`. Stored landing and referrer URLs exclude query strings and fragments. [Meta deduplication](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events) · [GA4 recommended events](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead)

Use `npm run build` for the Webpack production build.

## Testing checklist

- Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, and `npm run typecheck`.
- Submit local, international, pasted, and Bangla-digit Bangladesh numbers. Verify invalid length and prefixes, the shared mobile and WhatsApp number, optional email, the city search and Other field, and a non-Bangladesh country.
- Switch English and Bangla with campaign query parameters present. Revisit the root and check locale persistence. Validate translated FAQ, field errors, privacy page, and confirmation email.
- Submit the same mobile number using two formats and two browser sessions. Confirm one lead and one admin delivery job. Attempt simultaneous submission and verify disabled submit feedback and deduplication.
- Verify that a lead reaches Postgres before delivery. With staging credentials, check the admin email and reply address, optional confirmation, text versions, Dhaka timestamp, and phone/WhatsApp links. Simulate a failed send and confirm the worker retries the pending job after service recovers.
- Verify Turnstile rejection, expiry, hostname matching, honeypot rejection, and the rate limit against staging. Confirm the initially unchecked tracking consent gates both Meta and GA4 using each provider’s debug tools.
- Verify keyboard combobox and radio interaction, visible focus, announcements, reduced motion, and usability on a mid-range Android phone. Check widths 360, 390, 768, 1024, 1440, and 1920 and test with a slow mobile network.
- Run Lighthouse against the deployed production build in both languages. Mobile targets are performance 95+, LCP under 2.5 s, CLS under 0.1, and INP under 200 ms in field measurements.

## Project structure and scripts

- `src/app` contains localized marketing and legal routes, admin entry points, metadata routes, and API handlers.
- `src/components` contains UI primitives, layout, home sections, shared components, and animation orchestration.
- `src/features/registration` contains the form, popup, schema, conversion tracking, and server action.
- `src/lib/server` contains the database, CMS, admin, mail, configuration checks, and rate-limiting services. `src/lib/seo` builds page metadata.
- `src/content`, `src/i18n`, and `src/config` contain locale copy, routing and configuration. `src/styles` contains CSS and self-hosted fonts.
- `database` contains migrations and the optional embedded development database launcher. `public` contains deployable assets.

Use `npm run lint:fix` for ESLint fixes, `npm run format` for formatting, and `npm run analyze` for raw and gzip client chunk sizes. See the [complete environment list and deployment instructions](docs/DEPLOYMENT.md), [initial audit](docs/PRODUCTION_AUDIT.md), [verification checklist](docs/SECURITY.md), and [change inventory](docs/CHANGES.md).
