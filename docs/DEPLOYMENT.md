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

Optional development helpers are `npm run dev:local`, `npm run email:dev`, and `npm run analyze` for a fresh production bundle-size report. The development launcher uses loopback, no outbound mail, and a separate embedded database. Avoid deploying its local credentials or database directory.

<<<<<<< HEAD
<<<<<<< HEAD
| Configuration                                | Variables                                                                                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical site origin                        | `SITE_URL`                                                                                                                                     |
| MariaDB on Stellar or existing Neon Postgres | `DATABASE_URL`                                                                                                                                 |
| Turnstile                                    | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, optional `TURNSTILE_HOSTNAMES`                                                       |
| Upstash for PostgreSQL deployments           | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`                                                                        |
| HTTP delivery scheduler                      | `CRON_SECRET` for deployments using the authenticated HTTP scheduler                                                                            |
| Namecheap SMTP                               | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` or `SMTP_PASSWORD`, optional `FROM_EMAIL`, `ADMIN_EMAIL`, `CONTACT_EMAIL` |
| Resend alternative                           | `EMAIL_PROVIDER`, `RESEND_API_KEY`, `FROM_EMAIL`, optional `ADMIN_EMAIL`, `CONTACT_EMAIL`                                                      |
| Optional admin                               | `ADMIN_ENABLED` and a seeded `admin_accounts` row                                                                                              |
| Optional site content                        | `LAUNCH_DATE`, `WHATSAPP_CONTACT`                                                                                                              |
| Optional conversion reporting                | `META_PIXEL_ID` or `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, Vercel Preview only `META_TEST_EVENT_CODE`            |
| Optional proxy and CSP                       | `TRUSTED_PROXY_HEADER`, `CSP_MODE`                                                                                                             |
=======
=======
>>>>>>> parent of 71cba3a (commit)
| Configuration                 | Variables                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical site origin         | `SITE_URL`                                                                                                                                                     |
| Neon                          | `DATABASE_URL`                                                                                                                                                 |
| Turnstile                     | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, optional `TURNSTILE_HOSTNAMES`                                                                       |
| Upstash                       | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`                                                                                        |
| Delivery jobs                 | `CRON_SECRET`                                                                                                                                                  |
| Namecheap Private Email       | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` or `SMTP_PASSWORD`, optional `FROM_EMAIL`, `ADMIN_EMAIL`, `CONTACT_EMAIL`                 |
| Resend alternative            | `EMAIL_PROVIDER`, `RESEND_API_KEY`, `FROM_EMAIL`, optional `ADMIN_EMAIL`, `CONTACT_EMAIL`                                                                      |
| Optional admin                | `ADMIN_ENABLED`, `ADMIN_PASSWORD_HASH`                                                                                                                         |
| Optional site content         | `LAUNCH_DATE`, `WHATSAPP_CONTACT`                                                                                                                              |
| Optional conversion reporting | `META_PIXEL_ID` or `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `GA4_ID` or `NEXT_PUBLIC_GA4_ID`, preview-only `META_TEST_EVENT_CODE` |
| Optional proxy and CSP        | `TRUSTED_PROXY_HEADER`, `CSP_MODE`                                                                                                                             |
<<<<<<< HEAD
<<<<<<< HEAD
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of 71cba3a (commit)
=======
| Local only                    | `ADMIN_PASSWORD`, `DEV_PREVIEW`, launcher-managed `ATOMY_LOCAL_POSTGRES`                                                                                       |
>>>>>>> parent of c372b7e (before production commit)

## Vercel

1. Create separate production and preview Neon branches, least-privilege role credentials, Upstash databases or isolated test projects, Turnstile widgets or allowlisted hosts, and delivery recipients. Apply [schema.sql](../database/schema.sql) as the schema owner. Give the application role only row access needed for the existing queries. Keep ownership, DDL, and provider administration with separate credentials.
2. Use the branch deployment as a preview. Set `SITE_URL` to its exact HTTPS origin for that environment. Set the values in the table through Vercel settings. Use the Node 24 runtime family and verify the actual deployed patch version. The build installs with `npm ci` and runs `npm run build`.
<<<<<<< HEAD
<<<<<<< HEAD
3. Set a canonical production domain at the edge. Redirect alternate hosts and HTTP to that host over HTTPS. Production builds emit HSTS with subdomains and preload. Confirm all covered subdomains are on HTTPS before enabling the domain. Sending a preload directive does not submit the domain to a preload list.
4. Seed the database-backed [admin account](#provision-or-reset-the-admin-account) before enabling the portal. On PostgreSQL, pass `--postgres-sql` to the generator and apply the resulting statement as the database owner.
=======
=======
>>>>>>> parent of 71cba3a (commit)
3. Set a canonical production domain at the edge. Redirect alternate hosts and HTTP to that host over HTTPS. HSTS with subdomains and preload is emitted for HTTPS-configured builds. Confirm all covered subdomains are on HTTPS before enabling the domain. Sending a preload directive does not submit the domain to a preload list.
<<<<<<< HEAD
4. Keep the admin disabled until the production verifier is installed. Generate the verifier via `node scripts/hash-admin-password.mjs` using private stdin and a private output destination. Store it as `ADMIN_PASSWORD_HASH` in the host dashboard, then enable admin. Never distribute the password or verifier in a commit, browser build or log.
>>>>>>> parent of 71cba3a (commit)
=======
4. Keep the admin disabled until the production verifier is installed. The local plaintext password works only in non-hosted mode. Generate the verifier via `node scripts/hash-admin-password.mjs` using private stdin and a private output destination. Store it as `ADMIN_PASSWORD_HASH` in the host dashboard, then enable admin. Never distribute the password or verifier in a commit, browser build or log.
>>>>>>> parent of c372b7e (before production commit)
5. Start the hosted preview with `CSP_MODE=report-only`. Check the browser policy log with real Turnstile, opted-in analytics if enabled, and the video. Switch to enforcement and retest using the same origins. The repository defaults to enforcement after local policy and hydration testing.
6. Confirm the cron schedule is supported by your plan. Vercel sends the bearer token from the configured `CRON_SECRET`. For Namecheap, use the authorized mailbox and its app password with TLS port 465 or STARTTLS 587. Set `ADMIN_EMAIL` explicitly if the intended inbox differs from the application default.
7. Verify the canonical and both locales, admin access/noindex, public media, registration and deliberate failure handling, lead details, inbox delivery, and privacy disclosures. Check Chrome CSP events and provider error dashboards. Confirm the published support inbox is monitored before relying on security.txt.

<<<<<<< HEAD
## Namecheap Stellar

Check the exact Node.js version in cPanel under **Setup Node.js App**. The app requires Node.js `>=24.22.3 <25`, while [Namecheap's shared hosting software list](https://www.namecheap.com/support/knowledgebase/article.aspx/129/22/what-version-of-the-software-is-used-on-your-servers/) lists Node.js 24.13. Confirm the version available on your account before choosing Stellar for the app runtime. Namecheap cPanel Email can provide SMTP when the application runs on a separate host.

<<<<<<< HEAD
<<<<<<< HEAD
1. In **cPanel → Database Wizard**, create a MariaDB database. Copy its full prefixed name and create a dedicated application user. [Namecheap’s database setup instructions](https://www.namecheap.com/support/knowledgebase/article/9363/2180/how-to-create-and-maintain-databases-in-cpanel/)
2. In **phpMyAdmin**, select that database and import [schema-mariadb.sql](../database/schema-mariadb.sql). Use the cPanel database owner or a separate migration user for the import. Give the application user `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on this database and keep schema privileges with the migration user.
3. In **Setup Node.js App**, set `DATABASE_URL` to `mysql://CPANEL_USER:ENCODED_PASSWORD@localhost:3306/CPANEL_DATABASE`. Use the prefixed names shown by cPanel and percent-encode reserved characters in the password. The MariaDB connection is local to the app server. Keep [the remaining production settings](#runtime-and-configuration) in the host dashboard.
4. Create the [Stellar archive outside Namecheap](#build-the-stellar-upload-archive). In cPanel File Manager, extract it into a new app folder outside `public_html`. Enable **Show Hidden Files** if you need to inspect the inner `release/.next` directory. In **Setup Node.js App**, choose that app folder, your domain, Production mode, and `server.js` as the startup file. Add the production variables from [.env.example](../.env.example) before starting. The enclosed runtime needs neither **Run NPM Install** nor a build on cPanel.
5. Configure the [local cPanel email retry job](#local-cpanel-email-retry-job). Stellar uses the MariaDB counters for form rate limits and admin lockouts. You can remove `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`, and `CRON_SECRET` from the Stellar app after switching to this release.
6. Open the domain over HTTPS and submit a test registration. Check **Leads → View** in `/atomyadmin`, the support inbox in cPanel Webmail, and test publishing and unpublishing an uploaded image. Verify the Node version and HTTPS headers on the live host.

### Build the Stellar upload archive

Once [the workflow](../.github/workflows/stellar.yml) is on the repository's default branch, open **GitHub → Actions → Build Namecheap Stellar upload → Run workflow**. Select the branch to build and enter the public HTTPS origin and public Turnstile site key. Download the **namecheap-stellar** artifact when the run finishes and open its ZIP on your computer.

- Upload and extract `atomy-stellar-linux-x64.tar.gz` in the cPanel app folder. The top-level `server.js` starts the bundled Next.js server under `release/`, which holds its own runtime dependencies.
- Import `schema-mariadb.sql` separately through phpMyAdmin. The SQL file creates the empty tables and stays outside the web app.

An equivalent build on a Linux x64 machine with compatible glibc uses `npm ci` followed by `npm run package:stellar`, with `SITE_URL` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` exported before the build. The archive is written inside `.next`. Use the Linux archive for cPanel. Keep database passwords, the Turnstile secret, email credentials, and rate-limit secrets in cPanel's environment settings.

### Provision or reset the admin account

Import the schema before creating the account. Reimporting the current schema adds `admin_accounts` on an existing Stellar database without clearing existing tables. Run this from the project directory on a Mac with the required Node.js version:

```zsh
read -rs 'atomy_admin_password?Admin password: '
printf '\n'
printf '%s' "$atomy_admin_password" | node scripts/hash-admin-password.mjs --mariadb-sql
unset atomy_admin_password
```

Choose a password of at least 16 characters. Paste the generated SQL statement into **phpMyAdmin → SQL** for your app database and execute it as the database owner. It stores an Argon2id verifier for `admin`. Run the same steps with a new password to reset it. Set `ADMIN_ENABLED=true` in cPanel and remove any old `ADMIN_PASSWORD_HASH` or `ADMIN_PASSWORD` environment entries before starting this release. Sign in at `/atomyadmin` using the original password. Keep the generated SQL private.

### Local cPanel email retry job

Reimport the current MariaDB schema before deploying an update to an existing site. It adds `rate_limit_counters` and preserves existing tables.

In File Manager, create `.atomy-delivery.env` in your cPanel home directory, outside the web root, with permissions `0600`. Copy the existing values for `SITE_URL`, `DATABASE_URL`, `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_EMAIL`, and `CONTACT_EMAIL` into it as `NAME=value` lines. If you use conversion reporting, also copy its configuration. Keep the file private.

Add a five-minute schedule in **cPanel → Cron Jobs**. Use the Node executable under your cPanel Node environment and the worker within the uploaded build. Replace `CPANEL_USER` and `APP_ROOT` with your values:

```sh
/home/CPANEL_USER/nodevenv/APP_ROOT/24/bin/node --env-file=/home/CPANEL_USER/.atomy-delivery.env /home/CPANEL_USER/APP_ROOT/release/delivery-worker.cjs
```

For the ZIP using the hidden `.next` layout, use `APP_ROOT/.next/standalone/delivery-worker.cjs` in place of `APP_ROOT/release/delivery-worker.cjs`. The job retries queued delivery on the same hosting account and clears expired rate-limit counters. [Namecheap cron limits](https://www.namecheap.com/support/knowledgebase/article.aspx/1212/22/do-you-allow-cron-jobs/)

### Automatic releases from GitHub

1. Put the latest production changes on `main` and verify the first deployment using the manual Linux archive. Do database imports separately before releases that use new tables.
2. In cPanel, enable **Manage Shell** and authorize a dedicated GitHub deployment key under **SSH Access → Manage SSH Keys**. Keep the private key separate from personal SSH keys and verify that port `21098` works. [Namecheap SSH setup](https://www.namecheap.com/support/knowledgebase/article.aspx/1016/89/how-to-access-a-hosting-account-via-ssh/)
3. In GitHub **Settings → Secrets and variables → Actions → Variables**, add `STELLAR_HOST` (the server hostname), `STELLAR_USER` (your cPanel username), `STELLAR_APP_ROOT` (the cPanel app folder, such as `atomydiamonds`), `STELLAR_SITE_URL` (the public HTTPS origin), and `STELLAR_TURNSTILE_SITE_KEY` (the public Turnstile key). Leave `STELLAR_AUTO_DEPLOY` unset until the first deployment works.
4. Add `STELLAR_SSH_KEY` and `STELLAR_KNOWN_HOSTS` as GitHub Actions secrets. The latter is the verified SSH host-key line for port `21098`. Use the `stellar-production` environment when supported by your plan, or repository Actions secrets. Keep MariaDB, SMTP, Redis, and the Turnstile secret in cPanel. [GitHub environment settings](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
5. Set `STELLAR_AUTO_DEPLOY=true` and push or merge an edit to `main`. Actions builds on Linux, uploads the archive over SSH, switches the release, requests a Passenger restart, and checks `/en`. Check the Actions run after the first push to verify that your Stellar account honors the restart file. [Passenger restart behavior](https://www.phusionpassenger.com/docs/references/config_reference/apache/#passengerrestartdir)

## Existing Neon deployments

1. Run [schema.sql](../database/schema.sql) and then [runtime-role.sql](../database/runtime-role.sql) as the schema owner. The role script creates `atomy_web` with a restricted set of table privileges and revokes public access to the application tables and public schema creation.
2. In a session authenticated as the schema owner, run `ALTER ROLE atomy_web LOGIN PASSWORD '<temporary random password>';`. Immediately reset the role’s password from the Neon Console before using it. This keeps the final password out of SQL statement history. Copy the new connection string from **Connect** with `atomy_web` selected and save it as the app’s `DATABASE_URL`. Keep the owner connection for migrations. [Neon role password setup](https://neon.com/docs/manage/roles#set-a-first-password-on-a-role-created-with-sql)
3. In Neon, limit inbound connections to the app’s private network or its fixed outbound IP addresses. Verify connectivity from the app host and confirm an unapproved network cannot connect. [Neon IP allowlisting](https://neon.com/blog/restrict-access-to-your-neon-database-with-ip-allow)
4. Start the new release with the restricted role. Test registration, email delivery, and admin content changes. Purge any CDN-cached copies of the old public media route and deploy without the previous image optimizer cache.

## Standalone package

Run `npm ci` and `npm run build` on a machine with the same operating system, architecture, and libc as your production server. The build includes native image processing, so a package built on macOS needs a fresh Linux build for a Linux host. Set the production environment before building so compiled public settings match the deployment.

```sh
tar -czf .next/atomy-deploy.tar.gz -C .next/standalone .
```

Extract the archive into the app directory with hidden files enabled. The included `.next` directory contains the application routes and assets. Set the production environment on the host and start `server.js` with Node from the extracted directory. For compatible cPanel hosting, select `server.js` as the application startup file. The archive includes the runtime dependencies, so the extracted release can start without another install.

=======
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of c372b7e (before production commit)
## Node / VPS

Use a patched Node 24 runtime managed by the system service supervisor and run `npm ci`, `npm run build`, and `npm start` from the same release directory with the same scoped environment. Run the origin behind a managed HTTPS CDN or ingress. Firewall direct origin access. If the ingress overwrites `x-real-ip`, enable `TRUSTED_PROXY_HEADER=x-real-ip`; otherwise rate limits share one safe fallback bucket. Have your scheduler send the bearer header to the configured canonical delivery endpoint. Keep credentials in protected service configuration.

## Rollback and monitoring

Promote the last verified deployment on Vercel, or repoint the VPS release symlink to the prior release and restart the service. Keep the newer additive schema unless a rollback migration has been reviewed. Preserve leads and queued delivery state, confirm worker health, and rerun the smoke checklist. Monitor application 5xx, cron backlog, provider bounces, captcha failures and CSP reports. Add owner-approved error monitoring with PII scrubbing before sending full stack traces to an external service.

- [Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy)
- [Trusted Vercel request headers](https://vercel.com/docs/headers/request-headers)
- [Cloudflare Turnstile CSP](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)
- [Namecheap Private Email](https://www.namecheap.com/support/knowledgebase/article.aspx/1179/2175/general-private-email-configuration-for-mail-clients-and-mobile-devices/)
