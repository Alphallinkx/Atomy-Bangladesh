import "server-only";

import { randomUUID } from "node:crypto";

import type { Lead } from "@/features/registration/lead";
import { db, mysqlDate, storedJson,transaction } from "@/lib/server/database";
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
  return transaction(async (sql) => {
    try {
      await sql`INSERT INTO leads (id, mobile, payload, created_at)
          VALUES (${lead.id}, ${lead.values.mobile}, ${JSON.stringify(lead)}, ${mysqlDate(lead.registeredAt)})`;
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

export async function claimDeliveries(leadId: string | null, limit: number) {
  const leaseId = randomUUID();
  const rows = await transaction(async (sql) => {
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
  });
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
  await db()`
      UPDATE lead_deliveries
      SET delivered_at = CASE WHEN ${!errorCode} THEN UTC_TIMESTAMP(3) ELSE NULL END,
          available_at = TIMESTAMPADD(SECOND, ${delay}, UTC_TIMESTAMP(3)), lease_id = NULL,
          error_code = ${errorCode ?? null}, provider_message_id = ${providerMessageId ?? null}
      WHERE lead_id = ${job.lead.id} AND channel = ${job.channel} AND lease_id = ${job.leaseId}
    `;
}
