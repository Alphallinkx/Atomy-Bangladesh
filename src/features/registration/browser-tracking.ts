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

function load(src: string) {
  const script = document.createElement("script");
  const nonce =
    document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce;
  if (nonce) script.nonce = nonce;
  script.async = true;
  script.src = src;
  document.head.append(script);
}

type AnalyticsWindow = Window & {
  fbq?: ((...args: unknown[]) => void) & {
    loaded?: boolean;
    version?: string;
    queue?: unknown[][];
    callMethod?: (...args: unknown[]) => void;
    push?: (...args: unknown[]) => void;
  };
  _fbq?: (...args: unknown[]) => void;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

export function sendBrowserConversion(ids: TrackingIds, eventId: string) {
  const browser = window as AnalyticsWindow;
  if (ids.meta) {
    if (!browser.fbq) {
      const fbq: NonNullable<AnalyticsWindow["fbq"]> = (...args: unknown[]) => {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue?.push(args);
      };
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.push = fbq;
      browser.fbq = browser._fbq = fbq;
      load("https://connect.facebook.net/en_US/fbevents.js");
    }
    browser.fbq("init", ids.meta);
    browser.fbq("trackSingle", ids.meta, "Lead", {}, { eventID: eventId });
  }
  if (ids.ga) {
    if (!browser.gtag) {
      browser.dataLayer ??= [];
      browser.gtag = function () {
        // Google Tag expects the arguments object used by its official loader.
        // eslint-disable-next-line prefer-rest-params
        browser.dataLayer?.push(arguments);
      };
      load(
        `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids.ga)}`,
      );
      browser.gtag("js", new Date());
    }
    browser.gtag("config", ids.ga, {
      send_page_view: false,
      allow_google_signals: false,
    });
    browser.gtag("event", "generate_lead", {
      event_id: eventId,
      send_to: ids.ga,
    });
  }
}
