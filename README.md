# Atomy Bangladesh pre-launch

A bilingual Next.js campaign site with an interest form, Neon Postgres storage, a bilingual content manager, Namecheap SMTP, and optional conversion tracking.

## Production startup

Use the Node.js release pinned in `.nvmrc`. Set the values from [the environment template](.env.example) in your hosting dashboard before building. Supply the same configuration to the running app. Apply the database schema before accepting registrations.

```sh
npm ci
npm run build
npm start
```

New registrations are stored in Neon and emailed to `support@atomydiamonds.com` by default. Set `ADMIN_EMAIL` to override the recipient list. Open **Leads → View** in `/atomyadmin` to see the saved submission and delivery status.

## Production configuration

| Variables                                                                                         | Setup                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`, `CONTACT_EMAIL`                                                                       | Set the HTTPS campaign origin and a monitored campaign email address. The origin supplies canonical URLs and the default Turnstile hostname.                                                                                                  |
| `WHATSAPP_CONTACT`                                                                                | Set the international support number or paste the WhatsApp Business `https://wa.me/message/…` link to open a direct chat from the floating button.                                                                                            |
| `DATABASE_URL`                                                                                    | Create a Neon Postgres database and apply [database/schema.sql](database/schema.sql) in the Neon SQL Editor or with `psql "$DATABASE_URL" -f database/schema.sql`. A lead and its delivery jobs are inserted in one atomic statement.         |
| `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL`, `ADMIN_EMAIL` | Configure Namecheap cPanel Email as shown below.                                                                                                                                                                                              |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`                   | Create an Invisible Turnstile widget, authorize each deployment hostname and configure the matching keys. Set any additional permitted hostname in the comma-separated allowlist, including the primary hostname when overriding the default. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`                           | Use the Upstash Redis REST credentials and a long random salt. The registration action allows five requests per network identifier in a rolling ten-minute window.                                                                            |
| `CRON_SECRET`                                                                                     | Set a random secret so scheduled Vercel requests can authenticate to the pending delivery worker.                                                                                                                                             |
| `META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `META_TEST_EVENT_CODE`                  | Set the matching Meta Pixel ID and Conversions API token. The Graph API version can be changed independently. Use a test event code in staging and clear it for production.                                                                   |
| `GA4_ID`                                                                                          | Set the GA4 measurement ID for the optional browser conversion.                                                                                                                                                                               |
| `LAUNCH_DATE`                                                                                     | Optional ISO 8601 timestamp with an explicit offset, such as `2027-01-15T10:00:00+06:00`. A blank value hides the countdown and uses the pending-date FAQ answer.                                                                             |
| `ADMIN_ENABLED`                                                                                   | Seed the database-backed admin account and set `ADMIN_ENABLED=true` to expose `/atomyadmin` over HTTPS. Sign in as `admin` with the original password.                                                                                        |

### Namecheap cPanel Email

1. In cPanel, open **Email Accounts**, click **Create**, and create `support@atomydiamonds.com`.
2. In **Email Accounts → Connect Devices**, copy the secure outgoing server hostname. Set `EMAIL_PROVIDER=namecheap`, `SMTP_HOST` to that hostname, `SMTP_PORT=465`, `SMTP_USER=support@atomydiamonds.com`, and `SMTP_PASS` to the mailbox password in the app’s hosting dashboard. [Namecheap cPanel SMTP settings](https://www.namecheap.com/support/knowledgebase/article.aspx/9142/2186/general-configuration-for-mail-clients-and-mobile-devices/)
3. Set `ADMIN_EMAIL=support@atomydiamonds.com` and `CONTACT_EMAIL=support@atomydiamonds.com`. Leave `FROM_EMAIL` blank to send from the authenticated mailbox.
4. Submit a staging registration. Confirm it appears under **Leads** and the notification arrives in the support mailbox in cPanel Webmail.

Existing Namecheap Private Email installations can keep `SMTP_HOST=mail.privateemail.com` and their application password.

Existing Resend installations can set `EMAIL_PROVIDER=resend` with `RESEND_API_KEY` and a verified `FROM_EMAIL`.

### Admin panel

<<<<<<< HEAD
<<<<<<< HEAD
Import the schema for your database and [provision the admin account](docs/DEPLOYMENT.md#provision-or-reset-the-admin-account), then set `ADMIN_ENABLED=true`. Sign in at `/atomyadmin` with username `admin` and the original password.
=======
Apply the current [database schema](database/schema.sql) to the existing Neon database, then set `ADMIN_ENABLED=true`. Set `ADMIN_PASSWORD_HASH` to the generated verifier. Sign in at `/atomyadmin` with username `admin` and the original password.
>>>>>>> parent of 71cba3a (commit)
=======
Apply the current [database schema](database/schema.sql) to the existing Neon database, then set `ADMIN_ENABLED=true`. Set `ADMIN_PASSWORD_HASH` to the generated verifier. Sign in at `/atomyadmin` with username `admin` and the original password.
>>>>>>> parent of 71cba3a (commit)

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
- `database` contains the Postgres schema. `public` contains deployable assets.

Use `npm run lint:fix` for ESLint fixes, `npm run format` for formatting, and `npm run analyze` for raw and gzip client chunk sizes. See the [complete environment list and deployment instructions](docs/DEPLOYMENT.md), [initial audit](docs/PRODUCTION_AUDIT.md), [verification checklist](docs/SECURITY.md), and [change inventory](docs/CHANGES.md).
