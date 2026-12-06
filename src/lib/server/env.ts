import { z } from "zod/mini";

import { hasDatabaseSettings, mysqlSettings } from "./database-settings";
import { emailSettings } from "./email-settings";

const siteOrigin = z.url();
const id = z.string().check(z.regex(/^\d{1,30}$/));
const gaId = z.string().check(z.regex(/^G-[A-Z0-9]{4,20}$/));

export function validateRuntimeEnvironment(env = process.env) {
  const issues = new Set<string>();
  const check = (key: string, schema: z.ZodMiniType) => {
    const value = env[key];
    if (value && !schema.safeParse(value).success) issues.add(key);
  };
  check("SITE_URL", siteOrigin);
  check("CONTACT_EMAIL", z.email());
  if (
    (env.NODE_ENV === "production" || hasDatabaseSettings(env)) &&
    !mysqlSettings(env)
  )
    issues.add(
      "MySQL settings (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME or DATABASE_URL)",
    );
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
  if (env.NODE_ENV === "production") {
    for (const key of [
      "SITE_URL",
      "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      "TURNSTILE_SECRET_KEY",
      "RATE_LIMIT_SALT",
      "CRON_SECRET",
    ])
      if (!env[key]?.trim()) issues.add(key);
    if (!env.SITE_URL?.startsWith("https://")) issues.add("SITE_URL");
    if ((env.RATE_LIMIT_SALT?.length ?? 0) < 32) issues.add("RATE_LIMIT_SALT");
    if ((env.CRON_SECRET?.length ?? 0) < 32) issues.add("CRON_SECRET");
    if (!emailSettings(env)) issues.add("EMAIL_PROVIDER settings");
    if (
      env.ADMIN_ENABLED === "true" &&
      !/^[\w-]{22}\.[\w-]{43}$/.test(env.ADMIN_PASSWORD_HASH || "")
    )
      issues.add("ADMIN_PASSWORD_HASH");
    if (env.ADMIN_PASSWORD)
      issues.add("ADMIN_PASSWORD (use ADMIN_PASSWORD_HASH)");
    if (env.VERCEL_ENV === "production" && env.META_TEST_EVENT_CODE)
      issues.add("META_TEST_EVENT_CODE (preview only)");
  }
  if (issues.size)
    throw new Error(`Invalid deployment settings: ${[...issues].join(", ")}`);
}
