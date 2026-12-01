# Production audit

Baseline is commit `cad8554` on the `production-hardening` branch. Scope includes the two localized marketing and privacy pages, registration, admin CMS and lead tools, public media, and the authenticated delivery worker. The audit did not change application source.

## Security findings

| Severity | Finding                                                                                | Evidence and planned remediation                                                                                                                                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High     | No online login throttling for the shared administrator credential                     | Both admin handlers verify Basic Auth with constant-time digests but do not slow or reject repeated failures. Use persistent Upstash limits in production, a local development limiter, and a salted password verifier for production. Preserve the single operator role and sign-in workflow. |
| High     | Standalone deployments trust an unverified IP forwarding header                        | Vercel and standalone use different sources, with standalone trusting the leftmost incoming forwarded value. Enable platform-owned ingress headers only, and apply a shared fallback bucket when no trusted IP exists.                                                                         |
| Medium   | Public pages lack a script and connection CSP allowlist                                | Existing global CSP covers framing, forms, objects, and base URLs. Prepare report-only and enforced request-nonce modes. Keep deliberate inline scripts only with nonce or safe serialization. With per-request nonces, HTML must render dynamically.                                          |
| Medium   | Admin body limit trusts the declared size                                              | Chunked requests go directly to form parsing. Bound the actual body stream before decoding; reuse the existing media pixel cap and WebP re-encoding.                                                                                                                                           |
| Medium   | Admin origin accepts the request-derived host                                          | Mutations allow agreement with the host embedded in the route request. Compare against the deployment origin and documented explicit preview origins.                                                                                                                                          |
| Medium   | Public media performs database work on cold UUID requests without an application limit | Public image IDs are intentional. Add a capped request budget before database access and preserve valid external image previews and cache headers.                                                                                                                                             |
| Medium   | Production configuration is validated only in scattered call sites                     | Missing services lead to generic submission failure at runtime. Centralize validation and fail closed when configured production features are incomplete, with names-only diagnostics.                                                                                                         |
| Low      | Some baseline HTTP headers are missing                                                 | Explicitly configure HSTS for opted-in production domains, COOP, CORP and broader feature restrictions. Keep admin-specific no-store, noindex, no-referrer and CSP.                                                                                                                            |
| Low      | Lead inputs and email headers can be tightened                                         | The schema strips control characters and HTML rendering escapes data. Add rejection for angle-bracket markup and email newlines before normalization, bound selection inputs and sanitize subject fragments defensively.                                                                       |
| Low      | Additional custom metadata needs explicit reserved-key rejection                       | Admin already bounds and allowlists names but permits reserved prototype names such as constructor. Reject the complete reserved set.                                                                                                                                                          |
| Low      | No explicit global 404/error presentation, security contact or supply-chain CI         | Add route fallbacks, a security contact and CI. Confirm legal and deployment details with the owner.                                                                                                                                                                                           |

## Runtime inventory

| Entry                            | Current controls and limits                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/[locale]`, `/[locale]/privacy` | Locale allowlist. CMS content is rendered as React text; JSON-LD replaces literal less-than characters before insertion. Content is public. CMS database errors fall back to bundled content.                                                                                                                                                                            |
| Registration Server Action       | Zod schema, UUID event ID, 2 KB challenge token cap, bounded attribution fields, honeypot, server-side verification of Turnstile action and hostname, and Upstash five requests per ten minutes. Database deduplicates normalized numbers and saves delivery jobs atomically. Next uses its default action request body limit. Preview bypass requires development mode. |
| `GET /admin`                     | Server Basic Auth, no-store/noindex, constant-time credential comparison; shared operator can intentionally read every lead. UUID validation and parameterized filters. CSV prefix-escapes spreadsheet formulas and streams results.                                                                                                                                     |
| `POST /admin`                    | Same auth plus origin check; form fields, media IDs and settings allowlisted or bounded. Uploads accept only decodable raster formats, max file bytes and pixels, store random UUIDs and WebP bytes in Postgres. Database reference checks prevent deletion of attached assets. No SVG/XML uploads.                                                                      |
| `GET /api/media/[id]`            | Public immutable image bytes, UUID validation, parameterized lookup, WebP only, nosniff, ETag. There is no private-media concept.                                                                                                                                                                                                                                        |
| `GET /api/delivery`              | Bearer token, constant-time comparison after length check, bounded batch claim, leases and retry, no-store on results. No explicit rate limit. GET matches the existing Vercel cron interface.                                                                                                                                                                           |
| `/robots.txt`, `/sitemap.xml`    | Public. Admin and internal APIs excluded from indexing instructions, with an exception for public media. Canonicals come from the configured origin or authorized CMS overrides.                                                                                                                                                                                         |

Neon Postgres uses parameterized tagged SQL, including JSONB and media queries. No SQL concatenation or browser-held DB credential was found. Review role ownership and privileges on the deployed database, which is unavailable from this checkout. Namecheap SMTP uses TLS, recipient validation, and connection/socket timeouts. Resend remains an optional supported delivery path. Meta, GA, YouTube, and Turnstile are the only identified third-party browser integrations. YouTube is loaded on opening the dialog; analytics conversions require a separate form opt-in. Third-party request hosts are constants. No user-supplied remote fetch or open redirect was found.

The two explicit inline scripts are a constant preloader bootstrap and escaped Organization/FAQ JSON-LD. No application eval, new Function, innerHTML assignment or Math.random was found. Tokens and IDs use platform crypto. Existing regular expressions validate bounded registration, IDs, mail recipients, tracking parameters, credentials or admin fields and contain no identified exponential pattern. No custom encryption. App cookie usage is the public locale preference; auth has no cookie, session token, or browser credential storage. The registration popup stores only seen/completion state in browser session storage.

| Feature                                                                             | Applicability                                                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Public usernames, user accounts/sessions, OAuth, SAML/SSO, JWT, 2FA, password reset | N/A — not present. There is one server-side Basic Auth admin account.                                                           |
| GraphQL, WebSockets, application XML parser, 3D models, self-hosted video           | N/A — not present. Local static SVG assets are used as images.                                                                  |
| Postgres RLS/views, SECURITY DEFINER, Firebase, Supabase                            | No public database clients or exposed views/functions identified. Application-specific Neon roles are an infrastructure action. |
| Media uploads, Postgres, conversion analytics, outbound mail, captcha               | Present, controls are listed above.                                                                                             |

## Environment inventory

| Names                                                                                                                                | Consumer and exposure                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`, `CONTACT_EMAIL`, `LAUNCH_DATE`, `WHATSAPP_CONTACT`                                                                       | Server site configuration. Canonicals, countdown, and opted-in contact link values can appear in rendered output. |
| `DATABASE_URL`                                                                                                                       | Server Neon client and CMS availability only. Sensitive.                                                          |
| `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_PASSWORD`, `RESEND_API_KEY`, `ADMIN_EMAIL`, `FROM_EMAIL` | Server delivery settings. Passwords and API key are secret.                                                       |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`                                                      | Widget site key public by design; secret and host allowlist remain server-side.                                   |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`                                                              | Server rate limiter. Token and salt are secrets.                                                                  |
| `META_PIXEL_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `GA4_ID`, `NEXT_PUBLIC_GA4_ID`                                                         | IDs are public by design and passed to the registration UI.                                                       |
| `META_CAPI_TOKEN`, `META_GRAPH_VERSION`, `META_TEST_EVENT_CODE`                                                                      | Server conversions. Token is secret; test code is for staging.                                                    |
| `ADMIN_ENABLED`, `ADMIN_PASSWORD`, `CRON_SECRET`                                                                                     | Server auth only. Password and token are secret.                                                                  |
| `NODE_ENV`, `VERCEL`, `DEV_PREVIEW`, `ATOMY_LOCAL_POSTGRES`, `NODE_OPTIONS`                                                          | Runtime/platform and local development. Embedded database and simulated registration are development-only.        |

## Supply chain, source and asset cleanup

- `npm audit --json` reported zero advisories at all severities. npm latest returned the installed Next.js 16.4.6, React 19.3.1 and React DOM 19.3.1. The outdated report listed PGlite, Hook Form resolvers, Neon, Upstash rate limit, ESLint, Lucide, Nodemailer, Resend, Sharp, Tailwind Merge and TypeScript. Keep supported ESLint and TypeScript majors until their compatibility is verified. No abandoned direct runtime dependency was established.
- Gitleaks 8.30.1 scanned all three commits across all refs and a snapshot of all tracked and unignored worktree files. Both exited 0 with zero findings. Ignored local runtime data, local credentials, dependency caches and build output are outside the source snapshot. Verify public bundle content separately.
- Knip identified no unused npm dependencies. It flagged the Next-provided `server-only` marker as unlisted and the `contentDefaults` and `seoPath` exports as unconsumed. Keep the marker, make the two exports private. Demo lead data lives only in tests or email development preview and must stay out of public routes.
- Confirmed removal candidates are `public/images/quality.webp`, `public/images/wellness.webp`, and `public/images/atomy-quality-products.jpg`. Current imports, dynamic imports, string references, CSS, Next config, proxy, database schema, and public references do not reference these replaced card photos. The user-supplied retired JPEG remains in Git history. No other files or dependencies are planned for removal at this stage.
- Owner review: rendered but no longer reachable marketing imagery from any external bookmarks, public placeholder WhatsApp destination until a number is supplied, actual canonical host, and Terms wording. No lorem ipsum, default Next SVGs, public archives or tracked private config files identified. Preserve existing campaign attribution and marketing copy.

## Architecture, UI and baseline checks

- Routes, server business logic and content currently sit at the repository root. Plan a `src/` move with locale-aware route groups where practical, a registration feature, server-only services, separate metadata and content, and existing animation modules. Preserve URLs and transport contracts.
- Existing routes include landing, privacy, admin, delivery and media. Header logo, registration anchors, content links, legal, support email and social targets are present. The video and WhatsApp targets depend on third-party availability. Link checking must distinguish real failures from provider authentication, policy redirects and unreachable networks.
- Responsive code already uses safe-area insets, viewport units, grid breakpoints, labelling and reduced-motion. Potential items to test include short landscape dialogs, dense mobile language navigation, long CMS text, and the deliberate horizontal scrolling region in the admin lead table.
- SEO includes localized titles, canonical, alternates, Open Graph, X, sitemap, robots and Organization/FAQ structured data. Missing dedicated error views, Terms and some app icons/manifest. Terms and organization details require owner-approved content. Preserve public campaign design and reveal timing.
- Baseline ESLint and TypeScript passed. Default Turbopack build hit macOS worker-port EPERM in the current environment. Webpack fallback compiled; baseline measurements are recorded separately after serving that build. Existing database-driven pages and per-request CSP conflict with full build-time static generation, so choose explicit priorities and document the trade-off.

## Locked direct dependencies

| Direct dependency          | Locked version |
| -------------------------- | -------------- |
| `@electric-sql/pglite`     | 0.6.0          |
| `@hookform/resolvers`      | 7.0.9          |
| `@neondatabase/serverless` | 1.2.1          |
| `@react-email/ui`          | 6.11.17        |
| `@tailwindcss/postcss`     | 4.3.5          |
| `@types/node`              | 26.6.11        |
| `@types/nodemailer`        | 8.0.2          |
| `@types/react`             | 19.3.3         |
| `@types/react-dom`         | 19.3.0         |
| `@upstash/ratelimit`       | 2.2.3          |
| `@upstash/redis`           | 1.41.1         |
| `class-variance-authority` | 0.7.1          |
| `clsx`                     | 2.1.1          |
| `eslint`                   | 9.39.5         |
| `eslint-config-next`       | 16.4.6         |
| `gsap`                     | 3.15.1         |
| `lenis`                    | 1.3.29         |
| `lucide-react`             | 1.81.0         |
| `motion`                   | 14.14.0        |
| `next`                     | 16.4.6         |
| `next-intl`                | 4.16.2         |
| `nodemailer`               | 10.6.1         |
| `prettier`                 | 3.10.1         |
| `react`                    | 19.3.1         |
| `react-dom`                | 19.3.1         |
| `react-email`              | 6.11.17        |
| `react-hook-form`          | 7.92.0         |
| `resend`                   | 6.40.1         |
| `sharp`                    | 0.35.5         |
| `tailwind-merge`           | 3.7.1          |
| `tailwindcss`              | 4.3.5          |
| `tsx`                      | 4.23.15        |
| `typescript`               | 5.9.3          |
| `zod`                      | 4.6.7          |
