import type { MetadataRoute } from "next";
import { localeUrl } from "@/config/site";
import { locales } from "@/i18n/routing";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy"].flatMap((path) =>
    locales.map((locale) => ({
      url: localeUrl(locale, path),
      alternates: {
        languages: { en: localeUrl("en", path), bn: localeUrl("bn", path) },
      },
    })),
  );
}
