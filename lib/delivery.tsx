import "server-only";
import { Resend } from "resend";
import AdminRegistration from "@/emails/admin-registration";
import LeadConfirmation, {
  confirmationCopy,
  confirmationText,
} from "@/emails/lead-confirmation";
import { adminText } from "@/lib/email-content";
import { localeUrl } from "@/config/site";
import { interestLabels, type Lead } from "./lead";
import {
  claimDeliveries,
  completeDelivery,
  type DeliveryJob,
} from "./lead-store";
import { hash } from "./services";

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

async function sendEmail({ lead, channel }: DeliveryJob) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.FROM_EMAIL;
  if (!key || !from) throw new Error("Email not configured");

  const resend = new Resend(key);
  const admin = channel === "admin";
  const recipients = admin
    ? (process.env.ADMIN_EMAIL ?? "")
        .split(",")
        .map((email) => email.trim())
        .filter(Boolean)
    : [lead.values.email].filter(Boolean);
  if (!recipients.length) throw new Error("No recipient");

  const { error } = await resend.emails.send(
    {
      from,
      to: recipients,
      subject: admin
        ? `🆕 Atomy BD Registration: ${lead.values.name} – ${interestLabels[lead.values.interest]} (${lead.city})`
        : confirmationCopy(lead.values.language).subject,
      replyTo: admin
        ? lead.values.email || undefined
        : process.env.CONTACT_EMAIL || undefined,
      react: admin ? (
        <AdminRegistration lead={lead} />
      ) : (
        <LeadConfirmation
          name={lead.values.name}
          locale={lead.values.language}
        />
      ),
      text: admin
        ? adminText(lead)
        : confirmationText(lead.values.name, lead.values.language),
    },
    {
      idempotencyKey: `atomy/${channel}/${lead.id}`,
      signal: AbortSignal.timeout(12000),
    },
  );

  if (error) throw new Error("Resend delivery failed");
}

export async function processDeliveries(leadId: string | null, limit = 15) {
  const jobs = await claimDeliveries(leadId, limit);
  const results = await Promise.allSettled(
    jobs.map(async (job) => {
      let errorCode: string | undefined;
      try {
        if (job.channel === "meta") await reportMeta(job.lead);
        else await sendEmail(job);
      } catch {
        errorCode = job.channel === "meta" ? "meta_failed" : "email_failed";
      }
      await completeDelivery(job, errorCode);
      return !errorCode;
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
