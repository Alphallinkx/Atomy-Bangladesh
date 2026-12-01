# Production-hardening changes

## Audit and cleanup

- `docs/PRODUCTION_AUDIT.md` records the baseline and removal review.
- Removed the three superseded card images `public/images/quality.webp`, `public/images/wellness.webp`, and `public/images/atomy-quality-products.jpg`. The displayed cards use the current assets.
- `.editorconfig`, `.nvmrc`, `.gitignore`, `.env.example`, `package.json`, and `package-lock.json` align local and deployment configuration. The default build uses Webpack because the baseline Turbopack worker could not bind a local port on this host.

## Source moves

Route groups preserve the public URLs. Tests and tooling now resolve source through the configured aliases. The original paths and their replacements are listed below.

- `actions/submit-registration.ts` → `src/features/registration/actions.ts`
- `app/[locale]/layout.tsx` → `src/app/[locale]/layout.tsx`
- `app/[locale]/page.tsx` → `src/app/[locale]/(marketing)/page.tsx`
- `app/[locale]/privacy/page.tsx` → `src/app/[locale]/(legal)/privacy/page.tsx`
- `app/admin/route.ts` → `src/app/admin/route.ts`
- `app/api/delivery/route.ts` → `src/app/api/delivery/route.ts`
- `app/api/media/[id]/route.ts` → `src/app/api/media/[id]/route.ts`
- `app/fonts/OFL-Dancing-Script.txt` → `src/styles/fonts/OFL-Dancing-Script.txt`
- `app/fonts/OFL-Hind-Siliguri.txt` → `src/styles/fonts/OFL-Hind-Siliguri.txt`
- `app/fonts/OFL-Plus-Jakarta-Sans.txt` → `src/styles/fonts/OFL-Plus-Jakarta-Sans.txt`
- `app/fonts/dancing-script-600.woff2` → `src/styles/fonts/dancing-script-600.woff2`
- `app/fonts/hind-siliguri-400.woff2` → `src/styles/fonts/hind-siliguri-400.woff2`
- `app/fonts/hind-siliguri-700.woff2` → `src/styles/fonts/hind-siliguri-700.woff2`
- `app/fonts/plus-jakarta-sans.woff2` → `src/styles/fonts/plus-jakarta-sans.woff2`
- `app/globals.css` → `src/styles/globals.css`
- `app/robots.ts` → `src/app/robots.ts`
- `app/sitemap.ts` → `src/app/sitemap.ts`
- `components/form/browser-tracking.ts` → `src/features/registration/browser-tracking.ts`
- `components/form/combobox.tsx` → `src/features/registration/Combobox.tsx`
- `components/form/deferred-registration.tsx` → `src/features/registration/DeferredRegistration.tsx`
- `components/form/registration-experience.tsx` → `src/features/registration/RegistrationExperience.tsx`
- `components/form/registration-form.tsx` → `src/features/registration/RegistrationForm.tsx`
- `components/form/registration.tsx` → `src/features/registration/Registration.tsx`
- `components/form/turnstile.ts` → `src/features/registration/turnstile.ts`
- `components/form/validation.ts` → `src/features/registration/validation.ts`
- `components/sections/about-video.tsx` → `src/components/sections/home/AboutVideo.tsx`
- `components/sections/benefits.tsx` → `src/components/sections/home/Benefits.tsx`
- `components/sections/brand-band.tsx` → `src/components/sections/home/BrandBand.tsx`
- `components/sections/countdown.tsx` → `src/components/sections/home/Countdown.tsx`
- `components/sections/faq.tsx` → `src/components/sections/home/Faq.tsx`
- `components/sections/footer.tsx` → `src/components/layout/Footer.tsx`
- `components/sections/globe.tsx` → `src/components/sections/home/Globe.tsx`
- `components/sections/header.tsx` → `src/components/layout/Header.tsx`
- `components/sections/hero.tsx` → `src/components/sections/home/Hero.tsx`
- `components/sections/intro.tsx` → `src/components/animations/Intro.tsx`
- `components/sections/locale-switch.tsx` → `src/components/layout/LocaleSwitch.tsx`
- `components/sections/motion-layer.tsx` → `src/components/animations/MotionLayer.tsx`
- `components/ui/brand-pillar-icon.tsx` → `src/components/ui/BrandPillarIcon.tsx`
- `components/ui/button.tsx` → `src/components/ui/Button.tsx`
- `components/ui/flag.tsx` → `src/components/ui/Flag.tsx`
- `components/ui/logo.tsx` → `src/components/ui/Logo.tsx`
- `components/ui/whatsapp-chat.tsx` → `src/components/ui/WhatsappChat.tsx`
- `config/campaign-media.ts` → `src/config/campaign-media.ts`
- `config/locations.ts` → `src/config/locations.ts`
- `config/site.ts` → `src/config/site.ts`
- `emails/admin-registration.tsx` → `src/emails/AdminRegistration.tsx`
- `emails/lead-confirmation.tsx` → `src/emails/LeadConfirmation.tsx`
- `i18n/locales.ts` → `src/i18n/locales.ts`
- `i18n/request.ts` → `src/i18n/request.ts`
- `i18n/routing.ts` → `src/i18n/routing.ts`
- `lib/admin-ui.ts` → `src/lib/server/admin-ui.ts`
- `lib/cms-model.ts` → `src/content/cms-model.ts`
- `lib/cms-store.ts` → `src/lib/server/cms-store.ts`
- `lib/delivery.tsx` → `src/lib/server/delivery.tsx`
- `lib/email-content.ts` → `src/lib/server/email-content.ts`
- `lib/email-settings.ts` → `src/lib/server/email-settings.ts`
- `lib/lead-store.ts` → `src/lib/server/lead-store.ts`
- `lib/lead.ts` → `src/features/registration/lead.ts`
- `lib/page-metadata.ts` → `src/lib/seo/page-metadata.ts`
- `lib/registration-email.tsx` → `src/lib/server/registration-email.tsx`
- `lib/registration-fields.ts` → `src/features/registration/registration-fields.ts`
- `lib/registration-schema.ts` → `src/features/registration/registration-schema.ts`
- `lib/services.ts` → `src/lib/server/services.ts`
- `lib/utils.ts` → `src/lib/utils.ts`
- `messages/bn.json` → `src/content/messages/bn.json`
- `messages/en.json` → `src/content/messages/en.json`
- `proxy.ts` → `src/proxy.ts`

## Security, performance, and production essentials

- `src/app/admin/route.ts` now delegates to `src/lib/server/admin-route.ts`. The admin route, auth helper, and UI separate route mapping, credential handling, and presentation. Admin requests enforce hashed production credentials, origin and stream bounds, reserved-key filtering, and no-store responses.
- `src/proxy.ts`, `next.config.ts`, `src/instrumentation.ts`, `src/lib/server/env.ts`, and `.env.example` configure safe headers, CSP rollout, validated environment settings, sensitive-path 404 responses, and production build/logging controls.
- `src/lib/server/services.ts`, `src/app/api/delivery/route.ts`, `src/app/api/media/[id]/route.ts`, `src/features/registration/registration-schema.ts`, and registration and delivery mail helpers enforce trust boundaries, request budgets, data bounds and safe logging.
- `.github`, `.husky`, `eslint.config.mjs`, the npm manifest and lockfile, and tests add supply-chain checks, formatting and import rules, local pre-commit validation and defensive regression coverage.
- `src/features/registration/track-conversion.ts` separates consent-only browser tracking from the form's initial chunk. `src/lib/animations/gsap.ts` centralizes the existing plugin registration. `src/lib/server/cms-store.ts` shares media assignment reads per render. `scripts/analyze-bundles.mjs` reports emitted chunk size and gzip size.
- `src/styles/globals.css` and the admin UI preserve the original layout and improve mobile hit areas and viewport sizing. The route, UI and feature files touched in the security phase also received consistent import ordering.
- `src/app/[locale]/(legal)/terms/page.tsx`, `src/content/status-pages.ts`, the locale catch-all, and error files add localized legal placeholders and production fallback views. Header changes preserve the exact locale-switch route on the new page.
- `src/components/shared/StructuredData.tsx` moves JSON-LD rendering out of the marketing route and retains escaped payload and nonce. Metadata and manifest include the app and touch icons. `public/.well-known/security.txt` publishes the support contact.
- `scripts/hash-admin-password.mjs` generates an Argon2id verifier from private stdin. The shared footer now uses the current year.
- `README.md`, `docs/DEPLOYMENT.md`, and `docs/SECURITY.md` document setup, deployment, verification evidence and outstanding owner actions.
