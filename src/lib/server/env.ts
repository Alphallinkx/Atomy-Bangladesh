import "server-only";

import { z } from "zod/mini";

import { emailSettings } from "@/lib/server/email-settings";

const siteOrigin = z.url();
const id = z.string().check(z.regex(/^\d{1,30}$/));
<<<<<<< HEAD
<<<<<<< HEAD

export function usesMariaDb(url = process.env.DATABASE_URL ?? "") {
  return /^(mysql|mariadb):\/\//i.test(url);
}

export function metaTestEventCode(env = process.env) {
  return env.VERCEL === "1" && env.VERCEL_ENV === "preview"
    ? env.META_TEST_EVENT_CODE
    : undefined;
}
=======
const gaId = z.string().check(z.regex(/^G-[A-Z0-9]{4,20}$/));
>>>>>>> parent of 71cba3a (commit)
=======
const gaId = z.string().check(z.regex(/^G-[A-Z0-9]{4,20}$/));
>>>>>>> parent of 71cba3a (commit)

export function validateRuntimeEnvironment(env = process.env) {
  const issues = new Set<string>();
  const check = (key: string, schema: z.ZodMiniType) => {
    const value = env[key];
    if (value && !schema.safeParse(value).success) issues.add(key);
  };
  check("SITE_URL", siteOrigin);
  check("CONTACT_EMAIL", z.email());
<<<<<<< HEAD
<<<<<<< HEAD
  if (env.DATABASE_URL) {
    const db = z.url().safeParse(env.DATABASE_URL);
    if (!db.success) {
      issues.add("DATABASE_URL");
    } else {
      const url = new URL(db.data);
      if (url.protocol === "mysql:" || url.protocol === "mariadb:") {
        if (
          !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
          !url.username ||
          !url.password ||
          !/^\/[^/]+$/.test(url.pathname) ||
          url.hash ||
          url.search
        )
          issues.add("DATABASE_URL (local MariaDB)");
      } else if (!["postgres:", "postgresql:"].includes(url.protocol)) {
        issues.add("DATABASE_URL");
      }
    }
  }
  const onMariaDb = usesMariaDb(env.DATABASE_URL ?? "");
  if (!onMariaDb) check("UPSTASH_REDIS_REST_URL", z.url());
=======
=======
>>>>>>> parent of 71cba3a (commit)
  check("DATABASE_URL", z.url());
  check("UPSTASH_REDIS_REST_URL", z.url());
>>>>>>> parent of 71cba3a (commit)
  check("EMAIL_PROVIDER", z.enum(["namecheap", "resend"]));
  check("ADMIN_ENABLED", z.enum(["true", "false"]));
  check("CSP_MODE", z.enum(["report-only", "enforce"]));
  check("TRUSTED_PROXY_HEADER", z.literal("x-real-ip"));
  check("SMTP_PORT", z.enum(["465", "587"]));
  check("META_PIXEL_ID", id);
  check("NEXT_PUBLIC_META_PIXEL_ID", id);
  check("GA4_ID", gaId);
  check("NEXT_PUBLIC_GA4_ID", gaId);
  check("META_GRAPH_VERSION", z.string().check(z.regex(/^v\d+\.\d+$/)));
  if (env.LAUNCH_DATE && !Number.isFinite(Date.parse(env.LAUNCH_DATE)))
    issues.add("LAUNCH_DATE");
  if (env.SITE_URL && siteOrigin.safeParse(env.SITE_URL).success) {
    const origin = new URL(env.SITE_URL);
    if (
      !["https:", "http:"].includes(origin.protocol) ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash
    )
      issues.add("SITE_URL");
  }
  const deployed =
    env.NODE_ENV === "production" &&
    (env.VERCEL === "1" || env.SITE_URL?.startsWith("https://"));
  if (deployed) {
    for (const key of [
      "SITE_URL",
      "DATABASE_URL",
      "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      "TURNSTILE_SECRET_KEY",
    ])
      if (!env[key]?.trim()) issues.add(key);
    if (!env.SITE_URL?.startsWith("https://")) issues.add("SITE_URL");
<<<<<<< HEAD
    if (!onMariaDb) {
      for (const key of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"])
        if (!env[key]?.trim()) issues.add(key);
      if ((env.RATE_LIMIT_SALT?.length ?? 0) < 32)
        issues.add("RATE_LIMIT_SALT");
      if ((env.CRON_SECRET?.length ?? 0) < 32) issues.add("CRON_SECRET");
    }
    if (!emailSettings(env)) issues.add("EMAIL_PROVIDER settings");
<<<<<<< HEAD
    if (env.ADMIN_PASSWORD || env.ADMIN_PASSWORD_HASH)
      issues.add(
        "Remove ADMIN_PASSWORD and ADMIN_PASSWORD_HASH after provisioning admin_accounts",
      );
    if (env.META_TEST_EVENT_CODE && !metaTestEventCode(env))
=======
=======
    if ((env.RATE_LIMIT_SALT?.length ?? 0) < 32) issues.add("RATE_LIMIT_SALT");
    if ((env.CRON_SECRET?.length ?? 0) < 32) issues.add("CRON_SECRET");
    if (!emailSettings()) issues.add("EMAIL_PROVIDER settings");
>>>>>>> parent of c372b7e (before production commit)
    if (
      env.ADMIN_ENABLED === "true" &&
      !/^[\w-]{22}\.[\w-]{43}$/.test(env.ADMIN_PASSWORD_HASH || "")
    )
      issues.add("ADMIN_PASSWORD_HASH");
    if (env.ADMIN_ENABLED === "true" && env.ADMIN_PASSWORD)
      issues.add("ADMIN_PASSWORD (local only)");
    if (env.VERCEL_ENV === "production" && env.META_TEST_EVENT_CODE)
<<<<<<< HEAD
>>>>>>> parent of 71cba3a (commit)
=======
>>>>>>> parent of 71cba3a (commit)
      issues.add("META_TEST_EVENT_CODE (preview only)");
  }
  if (issues.size)
    throw new Error(`Invalid deployment settings: ${[...issues].join(", ")}`);
}
