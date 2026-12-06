import "server-only";

import { createHash, createHmac } from "node:crypto";
import { isIP } from "node:net";

import { site } from "@/config/site";
import { db, storedJson, transaction } from "@/lib/server/database";
import { mysqlSettings } from "@/lib/server/database-settings";
import { emailSettings } from "@/lib/server/email-settings";

export function servicesReady() {
  return Boolean(
    mysqlSettings() &&
    emailSettings() &&
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
    process.env.TURNSTILE_SECRET_KEY &&
    process.env.RATE_LIMIT_SALT,
  );
}

export function requestIp(headers: Headers) {
  const name =
    process.env.VERCEL === "1"
      ? "x-vercel-forwarded-for"
      : process.env.TRUSTED_PROXY_HEADER === "x-real-ip"
        ? "x-real-ip"
        : "";
  const ip = name ? headers.get(name)?.trim() : "";
  return ip && isIP(ip) !== 0 ? ip : "";
}

const policies = { registration: 5, admin: 120, media: 240, cron: 20 } as const;
type Scope = keyof typeof policies;

export async function scopedLimit(scope: Scope, ip: string) {
  const { RATE_LIMIT_SALT } = process.env;
  if (!mysqlSettings() || !RATE_LIMIT_SALT) {
    throw new Error("Rate limit service is not configured");
  }
  const id = createHmac("sha256", RATE_LIMIT_SALT)
    .update(`${scope}:${ip || "unavailable"}`)
    .digest("hex");
  // The upsert holds the bucket lock until the rolling-window update commits.
  return transaction(async (sql) => {
    await sql`INSERT INTO request_rate_limits (id, hits, expires_at)
      VALUES (${id}, JSON_ARRAY(), 0) ON DUPLICATE KEY UPDATE id = id`;
    const [bucket] = await sql`SELECT hits,
      CAST(UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000 AS UNSIGNED) AS now_ms
      FROM request_rate_limits WHERE id = ${id} FOR UPDATE`;
    if (!bucket) throw new Error("Rate limit bucket was not saved");
    const now = Number(bucket.now_ms);
    const hits = storedJson<number[]>(bucket.hits).filter(
      (hit) => hit > now - 600_000,
    );
    if (hits.length >= policies[scope]) return false;
    hits.push(now);
    await sql`UPDATE request_rate_limits SET hits = ${JSON.stringify(hits)},
      expires_at = ${now + 600_000} WHERE id = ${id}`;
    return true;
  });
}

export async function pruneExpiredRateLimits() {
  await db()`
    DELETE FROM request_rate_limits
    WHERE expires_at <= UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000
    ORDER BY expires_at LIMIT 1000
  `;
}

export const rateAllowed = (ip: string) => scopedLimit("registration", ip);

export async function verifyChallenge(token: string, ip: string) {
  if (!token) return false;
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY!,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!response.ok) throw new Error("Turnstile request failed");
  const result: { success?: boolean; action?: string; hostname?: string } =
    await response.json();
  const configured = (process.env.TURNSTILE_HOSTNAMES || site.url.hostname)
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return (
    result.success === true &&
    result.action === "lead_registration" &&
    !!result.hostname &&
    configured.includes(result.hostname.toLowerCase())
  );
}

export function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
