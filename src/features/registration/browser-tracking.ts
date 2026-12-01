"use client";

import { campaignFields } from "@/features/registration/registration-fields";
import type { Tracking } from "@/features/registration/registration-schema";
import type { Locale } from "@/i18n/routing";

export type TrackingIds = { meta: string; ga: string };

export function campaignData(locale: Locale): Tracking {
  const query = new URLSearchParams(window.location.search);
  const campaign: Tracking["campaign"] = {};
  for (const key of campaignFields) {
    const value = query.get(key);
    if (value) campaign[key] = value.slice(0, 450);
  }
  return {
    campaign,
    landingUrl: window.location.href.slice(0, 2000),
    referrer: document.referrer.slice(0, 2000),
    locale,
  };
}
