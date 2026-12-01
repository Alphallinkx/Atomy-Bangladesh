import { defineRouting } from "next-intl/routing";
import { locales } from "@/i18n/locales";

export { locales, type Locale } from "@/i18n/locales";

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
