import "server-only";

import { randomUUID } from "node:crypto";

import { neon } from "@neondatabase/serverless";

import type { Lead } from "@/features/registration/lead";
import type { DeliveryOutcome } from "@/lib/server/registration-email";

export type Channel = "admin" | "confirmation" | "meta";
export type DeliveryJob = {
  lead: Lead;
  channel: Channel;
  attempts: number;
  leaseId: string;
};

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Database is not configured");
  return neon(url);
}

export async function saveLead(lead: Lead, channels: Channel[]) {
  const sql = db();
  const added = await sql`
    WITH inserted AS (
      INSERT INTO leads (id, mobile, payload, created_at)
      VALUES (${lead.id}::uuid, ${lead.values.mobile}, ${JSON.stringify(lead)}::jsonb, ${lead.registeredAt}::timestamptz)
      ON CONFLICT DO NOTHING
      RETURNING id
    ), queued AS (
      INSERT INTO lead_deliveries (lead_id, channel)
        SELECT id, unnest(${channels}::text[]) FROM inserted
    )
    SELECT id FROM inserted
  `;
  if (added.length) return "inserted";
  const existing =
    await sql`SELECT id FROM leads WHERE id = ${lead.id}::uuid AND mobile = ${lead.values.mobile} LIMIT 1`;
  return existing.length ? "replayed" : "duplicate";
}

export async function claimDeliveries(leadId: string | null, limit: number) {
  const sql = db();
  const leaseId = randomUUID();
  const rows = await sql`
    WITH pending AS (
      SELECT lead_id, channel
      FROM lead_deliveries
      WHERE delivered_at IS NULL AND available_at <= now() AND (${leadId}::uuid IS NULL OR lead_id = ${leadId}::uuid)
      ORDER BY available_at, lead_id, channel
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    ), claimed AS (
      UPDATE lead_deliveries AS job
      SET lease_id = ${leaseId}::uuid, available_at = now() + interval '3 minutes', attempts = job.attempts + 1
      FROM pending WHERE job.lead_id = pending.lead_id AND job.channel = pending.channel
      RETURNING job.lead_id, job.channel, job.attempts
    )
    SELECT leads.payload, claimed.channel, claimed.attempts
    FROM claimed JOIN leads ON leads.id = claimed.lead_id
  `;
  return rows.map((item) => ({
    lead: item.payload as Lead,
    channel: item.channel as Channel,
    attempts: Number(item.attempts),
    leaseId,
  }));
}

export async function completeDelivery(
  job: DeliveryJob,
  outcome: DeliveryOutcome,
) {
  const sql = db();
  const backoff = Math.min(3600, 30 * 2 ** Math.min(job.attempts - 1, 7));
  const errorCode = outcome.errorCode;
  const delay = Math.max(
    backoff,
    (errorCode ? outcome.retryAfterSeconds : undefined) ?? 0,
  );
  const providerMessageId =
    outcome.errorCode === undefined ? outcome.providerMessageId : undefined;
  await sql`
    UPDATE lead_deliveries
    SET delivered_at = CASE WHEN ${!errorCode} THEN now() ELSE NULL END,
        available_at = now() + (${delay} * interval '1 second'), lease_id = NULL,
        error_code = ${errorCode ?? null}, provider_message_id = ${providerMessageId ?? null}
    WHERE lead_id = ${job.lead.id}::uuid AND channel = ${job.channel} AND lease_id = ${job.leaseId}::uuid
  `;
}
