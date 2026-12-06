import "server-only";

import { setTimeout as delay } from "node:timers/promises";

import { localeUrl } from "@/config/site";
import { applyContent } from "@/content/cms-model";
import type { Lead } from "@/features/registration/lead";
<<<<<<< HEAD
<<<<<<< HEAD
import { loadCmsText } from "@/lib/server/cms-text";
import { metaTestEventCode } from "@/lib/server/env";
=======
import { loadCms } from "@/lib/server/cms-store";
>>>>>>> parent of 71cba3a (commit)
=======
import { loadCms } from "@/lib/server/cms-store";
>>>>>>> parent of 71cba3a (commit)
import { claimDeliveries, completeDelivery } from "@/lib/server/lead-store";
import {
  type DeliveryOutcome,
  sendRegistrationEmail,
} from "@/lib/server/registration-email";
import { hash } from "@/lib/server/services";

function metaPixel() {
  return (
    process.env.META_PIXEL_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID || ""
  );
}

export function metaEnabled() {
  return Boolean(metaPixel() && process.env.META_CAPI_TOKEN);
}

async function reportMeta(lead: Lead) {
  if (!lead.values.analytics || !metaEnabled())
    throw new Error("Meta not configured");
  const version = process.env.META_GRAPH_VERSION || "v24.0";
  if (!/^v\d+\.\d+$/.test(version) || !/^\d+$/.test(metaPixel()))
    throw new Error("Invalid Meta configuration");
  const fbclid = lead.metadata.campaign.fbclid;
  const eventTime = Math.floor(Date.parse(lead.registeredAt) / 1000);
  const response = await fetch(
    `https://graph.facebook.com/${version}/${metaPixel()}/events`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.META_CAPI_TOKEN}`,
      },
      body: JSON.stringify({
        data: [
          {
            event_name: "Lead",
            event_time: eventTime,
            event_id: lead.id,
            action_source: "website",
            event_source_url: localeUrl(lead.metadata.locale),
            user_data: {
              ph: [hash(lead.values.mobile.slice(1))],
              ...(lead.values.email
                ? { em: [hash(lead.values.email.toLowerCase())] }
                : {}),
              ...(fbclid && /^[\w.-]{8,450}$/.test(fbclid)
                ? { fbc: `fb.1.${eventTime * 1000}.${fbclid}` }
                : {}),
            },
          },
        ],
        ...(process.env.META_TEST_EVENT_CODE
          ? { test_event_code: process.env.META_TEST_EVENT_CODE }
          : {}),
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("Meta delivery failed");
  const result: { events_received?: number } = await response.json();
  if (!result.events_received) throw new Error("Meta did not accept event");
}

export async function processDeliveries(leadId: string | null, limit = 15) {
  const jobs = await claimDeliveries(leadId, limit);
  const results = await Promise.allSettled(
    jobs.map(async (job, index) => {
      // Smooth backlog traffic so a scheduled batch cannot exhaust the API limit at once.
      if (leadId === null && index >= 5)
        await delay(Math.floor(index / 5) * 1100);
      let outcome: DeliveryOutcome = {};
      try {
        if (job.channel === "meta") await reportMeta(job.lead);
        else if (job.channel === "confirmation") {
          const locale = job.lead.values.language;
          const overrides = await loadCmsText(locale).catch(() => ({}));
          outcome = await sendRegistrationEmail(
            job.lead,
            job.channel,
            applyContent(locale, overrides).email,
          );
        } else outcome = await sendRegistrationEmail(job.lead, job.channel);
      } catch {
        outcome = {
          errorCode: job.channel === "meta" ? "meta_failed" : "email_failed",
        };
      }
      if (outcome.errorCode) {
        console.error("Atomy delivery pending retry", {
          channel: job.channel,
          code: outcome.errorCode,
          attempt: job.attempts,
        });
      }
      await completeDelivery(job, outcome);
      return !outcome.errorCode;
    }),
  );
  const delivered = results.filter(
    (result) => result.status === "fulfilled" && result.value,
  ).length;
  return {
    attempted: jobs.length,
    delivered,
    retrying: jobs.length - delivered,
  };
}
