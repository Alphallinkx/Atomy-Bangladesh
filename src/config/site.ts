import type { Locale } from "@/i18n/routing";

export const adminPath = "/atomyadmin";

export const site = {
  name: "Atomy Bangladesh",
  url: new URL(process.env.SITE_URL || "http://localhost:3000"),
  contact: process.env.CONTACT_EMAIL || "",
  timezone: "Asia/Dhaka",
  launchDate: process.env.LAUNCH_DATE || "",
};

export function launchTime() {
  const date = Date.parse(site.launchDate);
  return Number.isFinite(date) ? date : null;
}

export function localeUrl(locale: Locale, path = "") {
  return new URL(`/${locale}${path}`, site.url).toString();
}

export const faqKeys = ["registration", "free", "launch", "contact"] as const;
export const benefitKeys = [
  "personalCare",
  "wellness",
  "business",
  "community",
] as const;
