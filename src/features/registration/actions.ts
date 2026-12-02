"use server";

import { headers } from "next/headers";
import { after } from "next/server";

import { districtExists, districts } from "@/config/locations";
import { localeUrl, site } from "@/config/site";
import type { Lead } from "@/features/registration/lead";
import {
  type FieldName,
  fieldNames,
} from "@/features/registration/registration-fields";
import {
  submissionSchema,
  type SubmitResult,
} from "@/features/registration/registration-schema";
import { metaEnabled, processDeliveries } from "@/lib/server/delivery";
import { type Channel, saveLead } from "@/lib/server/lead-store";
import {
  rateAllowed,
  requestIp,
  servicesReady,
  verifyChallenge,
} from "@/lib/server/services";

function detectDevice(userAgent: string): Lead["device"] {
  if (!userAgent) return "Unknown";
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return "Tablet";
  return /Mobi|Android|iPhone|iPod/i.test(userAgent) ? "Mobile" : "Desktop";
}

export async function submitRegistration(
  input: unknown,
): Promise<SubmitResult> {
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success) {
    const fields = parsed.error.issues.flatMap((issue) =>
      issue.path[0] === "values" &&
      fieldNames.includes(issue.path[1] as FieldName)
        ? [issue.path[1] as FieldName]
        : [],
    );
    return fields.length
      ? { status: "invalid", fields: Array.from(new Set(fields)) }
      : { status: "error" };
  }

  const { values, metadata, challenge, website, eventId } = parsed.data;
  if (website.trim()) return { status: "verification" };

  if (!servicesReady()) return { status: "error" };
  try {
    const incoming = await headers();
    const ip = requestIp(incoming);
    if (!(await rateAllowed(ip))) return { status: "limited" };
    if (!(await verifyChallenge(challenge, ip)))
      return { status: "verification" };

    let landingUrl = localeUrl(metadata.locale);
    if (
      metadata.landingUrl &&
      new URL(metadata.landingUrl).origin === site.url.origin
    ) {
      landingUrl = metadata.landingUrl;
    }
    const city = districtExists(values.city)
      ? districts[values.city][0]
      : values.cityOther;
    const country =
      new Intl.DisplayNames(["en"], { type: "region" }).of(values.country) ??
      values.country;
    const lead: Lead = {
      id: eventId,
      values,
      metadata: { ...metadata, landingUrl },
      city,
      country,
      device: detectDevice(incoming.get("user-agent") ?? ""),
      registeredAt: new Date().toISOString(),
    };
    const channels: Channel[] = ["admin"];
    if (values.email) channels.push("confirmation");
    if (values.analytics && metaEnabled()) channels.push("meta");

    const result = await saveLead(lead, channels);
    if (result === "duplicate") return { status: "duplicate" };

    after(async () => {
      try {
        await processDeliveries(eventId, 3);
      } catch {
        console.error("Atomy delivery worker could not claim or update jobs");
      }
    });
    return { status: "success", eventId, isNew: result === "inserted" };
  } catch {
    console.error("Atomy registration service failed");
    return { status: "error" };
  }
}
