import type { Locale } from "@/i18n/locales";
import en from "@/content/messages/en.json";
import bn from "@/content/messages/bn.json";

const contentDefaults = { en, bn };
export const contentGroups = {
  nav: "Navigation",
  hero: "Hero and video",
  benefits: "Why Atomy",
  brand: "Global brand",
  faq: "FAQ",
  final: "Final call to action",
  form: "Registration form",
  registrationPopup: "Welcome registration popup",
  footer: "Footer",
  privacy: "Privacy page",
  email: "Confirmation email",
} as const;

export const imageSlots = {
  logo: "Site logo",
  footerLogo: "Footer logo",
  favicon: "Browser icon",
  hero: "Hero photo",
  personalCare: "Beauty & Personal Care Products",
  wellness: "Health & Wellness Products",
  business: "Business Opportunity",
  community: "Global Community",
  globe: "Global brand illustration",
} as const;

export const seoPages = {
  home: "Landing page",
  privacy: "Privacy page",
} as const;
export type SeoPage = keyof typeof seoPages;

export const seoFields = {
  title: "Page title",
  description: "Meta description",
  canonical: "Canonical URL",
  keywords: "Keywords (comma-separated)",
  author: "Author",
  robots: "Robots directives (comma-separated)",
  googleVerification: "Google site verification",
  ogTitle: "Open Graph title",
  ogDescription: "Open Graph description",
  ogUrl: "Open Graph URL",
  ogSiteName: "Open Graph site name",
  twitterTitle: "X title",
  twitterDescription: "X description",
  twitterSite: "X site handle",
  twitterCreator: "X creator handle",
  twitterCard: "X card type",
} as const;

export type SeoSettings = Partial<Record<keyof typeof seoFields, string>> & {
  additional: Record<string, string>;
};

export function contentFields(
  locale: Locale,
  section: keyof typeof contentGroups,
) {
  const fields: Record<string, string> = {};
  function visit(value: unknown, key: string) {
    if (typeof value === "string") fields[key] = value;
    else if (value && typeof value === "object") {
      for (const [name, item] of Object.entries(value))
        visit(item, `${key}.${name}`);
    }
  }
  visit(contentDefaults[locale][section], section);
  return fields;
}

export function applyContent(
  locale: Locale,
  overrides: Record<string, string>,
) {
  const messages = structuredClone(contentDefaults[locale]);
  function merge(node: unknown, prefix: string) {
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    for (const [key, value] of Object.entries(record)) {
      const field = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "string") record[key] = overrides[field] ?? value;
      else merge(value, field);
    }
  }
  merge(messages, "");
  return messages;
}
