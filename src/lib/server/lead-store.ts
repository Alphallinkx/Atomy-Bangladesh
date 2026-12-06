import "server-only";

import { randomUUID } from "node:crypto";

import type { Lead } from "@/features/registration/lead";
import {
  db,
  mariaDate,
  mariaTransaction,
  postgresDb,
  storedJson,
  usesMariaDb,
} from "@/lib/server/database";
import type { DeliveryOutcome } from "@/lib/server/registration-email";

export type Channel = "admin" | "confirmation" | "meta";
export type DeliveryJob = {
  lead: Lead;
  channel: Channel;
  attempts: number;
  leaseId: string;
};

type SaveResult = "inserted" | "replayed" | "duplicate";

export async function saveLead(
  lead: Lead,
  channels: Channel[],
): Promise<SaveResult> {
  if (usesMariaDb()) {
    return mariaTransaction(async (sql) => {
      try {
        await sql`INSERT INTO leads (id, mobile, payload, created_at)
          VALUES (${lead.id}, ${lead.values.mobile}, ${JSON.stringify(lead)}, ${mariaDate(lead.registeredAt)})`;
      } catch (error) {
        if ((error as { code?: string }).code !== "ER_DUP_ENTRY") throw error;
        const [existing] = await sql`SELECT id FROM leads
          WHERE id = ${lead.id} AND mobile = ${lead.values.mobile} FOR UPDATE`;
        return existing ? "replayed" : "duplicate";
      }
      for (const channel of channels) {
        await sql`INSERT INTO lead_deliveries (lead_id, channel) VALUES (${lead.id}, ${channel})`;
      }
      return "inserted";
    });
  }
  const sql = postgresDb();
  const [row] = await sql`
    WITH inserted AS (
      INSERT INTO leads (id, mobile, payload, created_at)
      VALUES (${lead.id}::uuid, ${lead.values.mobile}, ${JSON.stringify(lead)}::jsonb, ${lead.registeredAt}::timestamptz)
      ON CONFLICT DO NOTHING
      RETURNING id
    ), queued AS (
      INSERT INTO lead_deliveries (lead_id, channel)
        SELECT id, unnest(${channels}::text[]) FROM inserted
    )
    SELECT CASE
      WHEN EXISTS (SELECT 1 FROM inserted) THEN 'inserted'
      WHEN EXISTS (
        SELECT 1 FROM leads WHERE id = ${lead.id}::uuid AND mobile = ${lead.values.mobile}
      ) THEN 'replayed'
      ELSE 'duplicate'
    END AS result
  `;
  return row?.result as SaveResult;
}

async function claimPostgres(
  leadId: string | null,
  limit: number,
  leaseId: string,
) {
  return postgresDb()`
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
}

export async function claimDeliveries(leadId: string | null, limit: number) {
  const leaseId = randomUUID();
  const rows = usesMariaDb()
    ? await mariaTransaction(async (sql) => {
        const pending = await sql`
          SELECT lead_id, channel FROM lead_deliveries
          WHERE delivered_at IS NULL AND available_at <= UTC_TIMESTAMP(3)
            AND (${leadId} IS NULL OR lead_id = ${leadId})
          ORDER BY available_at, lead_id, channel
          LIMIT ${limit} FOR UPDATE SKIP LOCKED
        `;
        if (!pending.length) return [];
        for (const job of pending) {
          await sql`UPDATE lead_deliveries
            SET lease_id = ${leaseId}, available_at = UTC_TIMESTAMP(3) + INTERVAL 3 MINUTE,
                attempts = attempts + 1
            WHERE lead_id = ${job.lead_id} AND channel = ${job.channel}`;
        }
        return sql`SELECT l.payload, j.channel, j.attempts
          FROM lead_deliveries j JOIN leads l ON l.id = j.lead_id
          WHERE j.lease_id = ${leaseId}`;
      })
    : await claimPostgres(leadId, limit, leaseId);
  return rows.map((item) => ({
    lead: storedJson<Lead>(item.payload),
    channel: item.channel as Channel,
    attempts: Number(item.attempts),
    leaseId,
  }));
}

export async function completeDelivery(
  job: DeliveryJob,
  outcome: DeliveryOutcome,
) {
  const backoff = Math.min(3600, 30 * 2 ** Math.min(job.attempts - 1, 7));
  const errorCode = outcome.errorCode;
  const delay = Math.max(
    backoff,
    (errorCode ? outcome.retryAfterSeconds : undefined) ?? 0,
  );
  const providerMessageId =
    outcome.errorCode === undefined ? outcome.providerMessageId : undefined;
  if (usesMariaDb()) {
    await db()`
      UPDATE lead_deliveries
      SET delivered_at = CASE WHEN ${!errorCode} THEN UTC_TIMESTAMP(3) ELSE NULL END,
          available_at = TIMESTAMPADD(SECOND, ${delay}, UTC_TIMESTAMP(3)), lease_id = NULL,
          error_code = ${errorCode ?? null}, provider_message_id = ${providerMessageId ?? null}
      WHERE lead_id = ${job.lead.id} AND channel = ${job.channel} AND lease_id = ${job.leaseId}
    `;
    return;
  }
  await postgresDb()`
    UPDATE lead_deliveries
    SET delivered_at = CASE WHEN ${!errorCode} THEN now() ELSE NULL END,
        available_at = now() + (${delay} * interval '1 second'), lease_id = NULL,
        error_code = ${errorCode ?? null}, provider_message_id = ${providerMessageId ?? null}
    WHERE lead_id = ${job.lead.id}::uuid AND channel = ${job.channel} AND lease_id = ${job.leaseId}::uuid
  `;
}
