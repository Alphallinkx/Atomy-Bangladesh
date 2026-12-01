import "server-only";

import { site } from "@/config/site";
import {
  interestLabels,
  languageLabels,
  type Lead,
} from "@/features/registration/lead";

type Line = { label: string; value: string; href?: string };
const yesNo = (value: boolean) => (value ? "Yes" : "No");

export function emailGroups(lead: Lead): { title: string; rows: Line[] }[] {
  const { values, metadata } = lead;
  const stamp = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "long",
    timeZone: site.timezone,
  }).format(new Date(lead.registeredAt));
  return [
    {
      title: "Contact",
      rows: [
        { label: "Full name", value: values.name },
        { label: "Mobile", value: values.mobile, href: `tel:${values.mobile}` },
        { label: "WhatsApp", value: values.whatsapp, href: whatsappUrl(lead) },
        { label: "Same as mobile", value: yesNo(values.sameAsMobile) },
        {
          label: "Email",
          value: values.email,
          href: values.email
            ? `mailto:${encodeURIComponent(values.email).replace("%40", "@")}`
            : undefined,
        },
      ],
    },
    {
      title: "Location",
      rows: [
        { label: "City / District", value: lead.city },
        { label: "Other city entered", value: values.cityOther },
        { label: "Country", value: `${lead.country} (${values.country})` },
      ],
    },
    {
      title: "Preferences",
      rows: [
        { label: "Interested in", value: interestLabels[values.interest] },
        { label: "Preferred language", value: languageLabels[values.language] },
        { label: "Launch contact consent", value: yesNo(values.consent) },
        {
          label: "Optional measurement consent",
          value: yesNo(values.analytics),
        },
      ],
    },
    {
      title: "Tracking",
      rows: [
        { label: "UTM source", value: metadata.campaign.utm_source ?? "" },
        { label: "UTM medium", value: metadata.campaign.utm_medium ?? "" },
        { label: "UTM campaign", value: metadata.campaign.utm_campaign ?? "" },
        { label: "UTM content", value: metadata.campaign.utm_content ?? "" },
        { label: "UTM term", value: metadata.campaign.utm_term ?? "" },
        { label: "UTM ID", value: metadata.campaign.utm_id ?? "" },
        {
          label: "UTM source platform",
          value: metadata.campaign.utm_source_platform ?? "",
        },
        {
          label: "UTM creative format",
          value: metadata.campaign.utm_creative_format ?? "",
        },
        {
          label: "UTM marketing tactic",
          value: metadata.campaign.utm_marketing_tactic ?? "",
        },
        { label: "Facebook click ID", value: metadata.campaign.fbclid ?? "" },
        { label: "Referrer", value: metadata.referrer },
        { label: "Landing page", value: metadata.landingUrl },
        { label: "UI language", value: languageLabels[metadata.locale] },
        { label: "Device", value: lead.device },
        { label: "Registered (Asia/Dhaka)", value: stamp },
        { label: "Event ID", value: lead.id },
      ],
    },
  ];
}

export function whatsappUrl(lead: Lead) {
  return `https://wa.me/${lead.values.whatsapp.slice(1)}`;
}

export const previewLead: Lead = {
  id: "538682cc-f190-49d6-afab-39a4bb2a5019",
  values: {
    name: "Ayesha Rahman",
    mobile: "+8801700000000",
    whatsapp: "+8801700000000",
    email: "ayesha@example.com",
    city: "dhaka",
    cityOther: "",
    country: "BD",
    interest: "both",
    language: "bn",
    consent: true,
    analytics: false,
    sameAsMobile: true,
  },
  metadata: {
    campaign: {
      utm_source: "facebook",
      utm_medium: "social",
      utm_campaign: "bd-launch",
    },
    referrer: "https://www.facebook.com/",
    landingUrl: "https://example.com/en",
    locale: "en",
  },
  city: "Dhaka",
  country: "Bangladesh",
  device: "Mobile",
  registeredAt: "2026-11-24T04:15:00.000Z",
};

export function adminText(lead: Lead) {
  return [
    "New Atomy Bangladesh registration",
    ...emailGroups(lead).flatMap((group) => [
      "",
      group.title,
      ...group.rows.map(({ label, value }) => `${label}: ${value || "—"}`),
    ]),
    "",
    `WhatsApp: ${whatsappUrl(lead)}`,
  ].join("\n");
}
