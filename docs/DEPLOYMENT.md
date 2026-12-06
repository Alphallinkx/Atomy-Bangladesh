# Deployment

## Runtime and configuration

Use the Node 24 release pinned in `.nvmrc` and the single npm lockfile.

```sh
nvm use
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Set the environment in your host dashboard before building and starting the application. Production startup requires the HTTPS site origin and all registration and delivery services.

| Configuration                 | Variables                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical site origin         | `SITE_URL`                                                                                                                                                     |
| MySQL 8                       | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, optional `DB_SSL_CA`                                                                                |
| Turnstile                     | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, optional `TURNSTILE_HOSTNAMES`                                                                       |
| MySQL rate limiting           | `RATE_LIMIT_SALT`                                                                                                                                              |
| Delivery jobs                 | `CRON_SECRET`                                                                                                                                                  |
| Namecheap SMTP                | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` or `SMTP_PASSWORD`, optional `FROM_EMAIL`, `ADMIN_EMAIL`, `CONTACT_EMAIL`                 |
| Resend alternative            | `EMAIL_PROVIDER`, `RESEND_API_KEY`, `FROM_EMAIL`, optional `ADMIN_EMAIL`, `CONTACT_EMAIL`                                                                      |
| Optional admin                | `ADMIN_ENABLED`, `ADMIN_PASSWORD_HASH`                                                                                                                         |
| Optional site content         | `LAUNCH_DATE`, `WHATSAPP_CONTACT`                                                                                                                              |
| Optional conversion reporting | `META_PIXEL_ID` or `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `GA4_ID` or `NEXT_PUBLIC_GA4_ID`, preview-only `META_TEST_EVENT_CODE` |
| Optional proxy and CSP        | `TRUSTED_PROXY_HEADER`, `CSP_MODE`                                                                                                                             |

## Vercel

1. Create separate MySQL 8 databases for production and preview. Apply [schema.sql](../database/schema.sql) to each using the database owner. Give the application user SELECT, INSERT, UPDATE, and DELETE on that database. Remote connections verify TLS certificates. If your provider uses a private CA, add its PEM to `DB_SSL_CA`. Use a host reachable from Vercel, and enter the database password directly in `DB_PASSWORD`.
2. Use the branch deployment as a preview. Set `SITE_URL` to its exact HTTPS origin for that environment. Set the values in the table through Vercel settings. Use the Node 24 runtime family and verify the actual deployed patch version. The build installs with `npm ci` and runs `npm run build`.
3. Set a canonical production domain at the edge. Redirect alternate hosts and HTTP to that host over HTTPS. HSTS with subdomains and preload is emitted for HTTPS-configured builds. Confirm all covered subdomains are on HTTPS before enabling the domain. Sending a preload directive does not submit the domain to a preload list.
4. Keep the admin disabled until the production verifier is installed. Generate the verifier via `node scripts/hash-admin-password.mjs` using private stdin and a private output destination. Store it as `ADMIN_PASSWORD_HASH` in the host dashboard, then enable admin. Never distribute the password or verifier in a commit, browser build or log.
5. Start the hosted preview with `CSP_MODE=report-only`. Check the browser policy log with real Turnstile, opted-in analytics if enabled, and the video. Switch to enforcement and retest using the same origins. The repository defaults to enforcement after local policy and hydration testing.
6. Confirm the cron schedule is supported by your plan. Vercel sends the bearer token from the configured `CRON_SECRET`. For Namecheap cPanel Email, use the secure outgoing host from **Email Accounts → Connect Devices**, port 465, the full mailbox address and its mailbox password. Set `ADMIN_EMAIL` explicitly to replace an older recipient override.
7. Verify the canonical and both locales, admin access/noindex, public media, registration and deliberate failure handling, lead details, inbox delivery, and privacy disclosures. Check Chrome CSP events and provider error dashboards. Confirm the published support inbox is monitored before relying on security.txt.

## Namecheap Stellar

Check the exact Node.js version in cPanel under **Setup Node.js App**. The app requires Node.js `>=24.22.3 <25`, while [Namecheap's shared hosting software list](https://www.namecheap.com/support/knowledgebase/article.aspx/129/22/what-version-of-the-software-is-used-on-your-servers/) lists Node.js 24.13. Confirm the version available on your account before choosing Stellar for the app runtime. Namecheap cPanel Email can provide SMTP when the application runs on a separate host.

## Node / VPS

Use a patched Node 24 runtime managed by the system service supervisor and run `npm ci`, `npm run build`, and `npm start` from the same release directory with the same scoped environment. Run the origin behind a managed HTTPS CDN or ingress. Firewall direct origin access. If the ingress overwrites `x-real-ip`, enable `TRUSTED_PROXY_HEADER=x-real-ip`; otherwise rate limits share one safe fallback bucket. Have your scheduler send the bearer header to the configured canonical delivery endpoint. Keep credentials in protected service configuration.

## Rollback and monitoring

Promote the last verified deployment on Vercel, or repoint the VPS release symlink to the prior release and restart the service. Keep the newer additive schema unless a rollback migration has been reviewed. Preserve leads and queued delivery state, confirm worker health, and rerun the smoke checklist. Monitor application 5xx, cron backlog, provider bounces, captcha failures and CSP reports. Add owner-approved error monitoring with PII scrubbing before sending full stack traces to an external service.

- [Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy)
- [Trusted Vercel request headers](https://vercel.com/docs/headers/request-headers)
- [Cloudflare Turnstile CSP](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)
- [Namecheap cPanel SMTP settings](https://www.namecheap.com/support/knowledgebase/article.aspx/9142/2186/general-configuration-for-mail-clients-and-mobile-devices/)
