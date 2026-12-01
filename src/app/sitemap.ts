import type { MetadataRoute } from "next";

import { type SeoPage, seoPages } from "@/content/cms-model";
import { locales } from "@/i18n/routing";
import { seoAlternates } from "@/lib/seo/page-metadata";
import { getPublicCms } from "@/lib/server/cms-store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await Promise.all(
    (Object.keys(seoPages) as SeoPage[]).map(async (page) => {
      const [languages, indexable] = await Promise.all([
        seoAlternates(page),
        Promise.all(
          locales.map(async (locale) => {
            const { seo } = await getPublicCms(locale);
            const robots = seo[page]?.settings.robots || "";
            return {
              locale,
              index: !/(?:^|,)\s*(?:noindex|none)\s*(?:,|$)/i.test(robots),
            };
          }),
        ),
      ]);
      const indexableLanguages = Object.fromEntries(
        indexable
          .filter(({ index }) => index)
          .map(({ locale }) => [locale, languages[locale]]),
      );
      return [...new Set(Object.values(indexableLanguages))].map((url) => ({
        url,
        alternates: { languages: indexableLanguages },
      }));
    }),
  );
  return entries.flat();
}
