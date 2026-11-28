# Atomy Bangladesh pre-launch

A bilingual Next.js campaign site with an interest form, Neon Postgres storage, Resend email, and optional conversion tracking.

## Local setup

Use Node.js 22 or later.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [English](http://localhost:3000/en) or [বাংলা](http://localhost:3000/bn). The root URL remembers the selected language. With `DEV_PREVIEW=1`, the form accepts valid test submissions and checks duplicates in process memory. Restarting the development server clears those registrations. Production builds always use the configured services.

## Where intake emails appear

- In local preview mode, the form accepts test submissions in memory. Open the [admin email preview](http://localhost:3001/preview/admin-registration) after running `npm run email:dev` to view an example with sample data.
- With live services configured, each new registration is emailed to `ahmadmanan404@gmail.com` by default. Set `ADMIN_EMAIL` to override the recipient list. Check Resend’s email activity for send status. If a visitor supplied an email address, they also receive a confirmation in their selected language.
- To test live delivery locally, configure the services below and set `DEV_PREVIEW=0`.

## Production configuration

| Variables                                                                        | Setup                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`, `CONTACT_EMAIL`                                                      | Set the HTTPS campaign origin and a monitored campaign email address. The origin supplies canonical URLs and the default Turnstile hostname.                                                                                                  |
| `DATABASE_URL`                                                                   | Create a Neon Postgres database and apply [database/schema.sql](database/schema.sql) in the Neon SQL Editor or with `psql "$DATABASE_URL" -f database/schema.sql`. A lead and its delivery jobs are inserted in one atomic statement.         |
| `RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_EMAIL`                                    | Use a sending key and a From address on a verified domain. Use the default Gmail recipient or set a comma-separated `ADMIN_EMAIL` override.                                                                                                   |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`  | Create an Invisible Turnstile widget, authorize each deployment hostname and configure the matching keys. Set any additional permitted hostname in the comma-separated allowlist, including the primary hostname when overriding the default. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`          | Use the Upstash Redis REST credentials and a long random salt. The registration action allows five requests per network identifier in a rolling ten-minute window.                                                                            |
| `CRON_SECRET`                                                                    | Set a random secret so scheduled Vercel requests can authenticate to the pending delivery worker.                                                                                                                                             |
| `META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `META_TEST_EVENT_CODE` | Set the matching Meta Pixel ID and Conversions API token. The Graph API version can be changed independently. Use a test event code in staging and clear it for production.                                                                   |
| `GA4_ID`                                                                         | Set the GA4 measurement ID for the optional browser conversion.                                                                                                                                                                               |
| `LAUNCH_DATE`                                                                    | Optional ISO 8601 timestamp with an explicit offset, such as `2027-01-15T10:00:00+06:00`. A blank value hides the countdown and uses the pending-date FAQ answer.                                                                             |
| `ADMIN_ENABLED`, `ADMIN_PASSWORD`                                                | Set `ADMIN_ENABLED=true` and a unique strong password to expose `/admin` over HTTPS. Sign in with username `admin` and the configured password to filter and export leads.                                                                    |

### Resend domain verification

1. Add a domain or subdomain you control in Resend and publish the DNS records it provides for SPF and DKIM.
2. Wait for Resend to show the domain as verified, then generate a sending API key for that domain.
3. Set `FROM_EMAIL` to an address such as `Atomy Bangladesh <updates@launch.example.com>`. Set `CONTACT_EMAIL` to an inbox the campaign team monitors.
4. Submit a staging lead and check the Gmail inbox, the optional confirmation, and reply addresses. Resend uses the verified domain for `FROM_EMAIL`. Your Gmail address is the recipient. [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction)

### Vercel deployment

1. Import this project as a Next.js app and add the environment variables to the intended Preview and Production environments. Use separate data stores and recipients for staging when possible.
2. Point the campaign domain to Vercel, set `SITE_URL`, and add the hostname to Turnstile. Redeploy after changing build-time variables, including public keys and localized page configuration.
3. Replace the illustrative assets in `public/images` with the approved campaign imagery, retaining the existing names or updating the imports. Replace the typographic logo and favicon with approved brand assets. Set `CONTACT_EMAIL` and verify the campaign privacy copy.
4. Deploy and run the checklist below. The included Vercel cron is daily for compatibility with Hobby deployments. For a production plan supporting higher frequency, use `*/5 * * * *` to shorten recovery time for failed delivery jobs. [Vercel cron jobs](https://vercel.com/docs/schedules/cron-jobs)

The server schedules delivery immediately after a successful database write. The scheduled worker spaces out pending sends and respects provider retry delays. Apply the current database schema before deploying this update, including to existing databases. Accepted sends are recorded in `lead_deliveries.provider_message_id` for lookup in Resend. In the admin table, **Sent** means Resend accepted the message. Inbox delivery and bounces are visible in Resend. Review pending admin jobs when troubleshooting a provider outage. Resend's idempotency window is 24 hours, so check provider logs before manually replaying an older job whose acceptance is uncertain. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys)

Optional tracking requires a separate opt-in. Meta Pixel and Conversions API share the same event ID and event name. GA4 fires `generate_lead` in the browser. Marketing metadata uses an allowlist of UTM keys and `fbclid`. Stored landing and referrer URLs exclude query strings and fragments. [Meta deduplication](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events) · [GA4 recommended events](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead)

Use `npm run build -- --webpack` as a local production check if the environment restricts Turbopack’s worker ports. The default build uses Turbopack.

## Testing checklist

- Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, and `npm run typecheck`.
- Submit local, international, pasted, and Bangla-digit Bangladesh numbers. Verify invalid length and prefixes, the shared mobile and WhatsApp number, optional email, the city search and Other field, and a non-Bangladesh country.
- Switch English and Bangla with campaign query parameters present. Revisit the root and check locale persistence. Validate translated FAQ, field errors, privacy page, and confirmation email.
- Submit the same mobile number using two formats and two browser sessions. Confirm one lead and one admin delivery job. Attempt simultaneous submission and verify disabled submit feedback and deduplication.
- Verify that a lead reaches Postgres before delivery. With staging credentials, check the admin email and reply address, optional confirmation, text versions, Dhaka timestamp, and phone/WhatsApp links. Simulate a failed send and confirm the worker retries the pending job after service recovers.
- Verify Turnstile rejection, expiry, hostname matching, honeypot rejection, and the rate limit against staging. Confirm the initially unchecked tracking consent gates both Meta and GA4 using each provider’s debug tools.
- Verify keyboard combobox and radio interaction, visible focus, announcements, reduced motion, and usability on a mid-range Android phone. Check widths 360, 390, 768, 1024, 1440, and 1920 and test with a slow mobile network.
- Run Lighthouse against the deployed production build in both languages. Mobile targets are performance 95+, LCP under 2.5 s, CLS under 0.1, and INP under 200 ms in field measurements.
