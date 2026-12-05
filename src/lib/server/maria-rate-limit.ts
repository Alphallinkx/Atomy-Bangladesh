import "server-only";

import { createHmac } from "node:crypto";

import { mariaQuery, mariaTransaction } from "@/lib/server/database";

const windowSeconds = 600;
const adminKey = "admin:login-failures";
const maxFailures = 10;

async function increment(key: string, cooldownAt = 0) {
  return mariaTransaction(async (sql) => {
    await sql`INSERT INTO rate_limit_counters (counter_key, hits, expires_at)
      VALUES (${key}, 1, TIMESTAMPADD(SECOND, ${windowSeconds}, UTC_TIMESTAMP(3)))
      ON DUPLICATE KEY UPDATE
        hits = IF(expires_at <= UTC_TIMESTAMP(3), 1, LEAST(hits + 1, 1000000)),
        expires_at = IF(expires_at <= UTC_TIMESTAMP(3) OR hits = ${cooldownAt},
          TIMESTAMPADD(SECOND, ${windowSeconds}, UTC_TIMESTAMP(3)), expires_at)`;
    const [row] =
      await sql`SELECT hits FROM rate_limit_counters WHERE counter_key = ${key}`;
    if (!row) throw new Error("Rate limit counter was not saved");
    return Number(row.hits);
  });
}

export async function mariaRateAllowed(
  scope: string,
  ip: string,
  limit: number,
) {
  const credential = new URL(process.env.DATABASE_URL!).password;
  const key = createHmac("sha256", credential)
    .update(`atomy:rate-limit:${scope}:${ip || "unavailable"}`)
    .digest("hex");
  return (await increment(key)) <= limit;
}

export async function mariaLoginLocked() {
  const [row] = await mariaQuery()`SELECT hits FROM rate_limit_counters
    WHERE counter_key = ${adminKey} AND expires_at > UTC_TIMESTAMP(3)`;
  return Number(row?.hits ?? 0) >= maxFailures;
}

export async function mariaRecordFailure() {
  return (await increment(adminKey, maxFailures)) >= maxFailures;
}

export async function deleteExpiredRateLimits() {
  await mariaQuery()`DELETE FROM rate_limit_counters
    WHERE expires_at <= UTC_TIMESTAMP(3) ORDER BY expires_at LIMIT 1000`;
}
