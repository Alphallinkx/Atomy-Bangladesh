import { defineRouting } from "next-intl/routing";
import { locales } from "./locales";

export { locales, type Locale } from "./locales";

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
