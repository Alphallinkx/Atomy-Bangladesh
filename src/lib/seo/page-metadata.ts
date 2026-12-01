import type { Metadata } from "next";

import { localeUrl, site } from "@/config/site";
import { applyContent, type SeoPage } from "@/content/cms-model";
import type { Locale } from "@/i18n/locales";
import { getPublicCms, mediaUrl } from "@/lib/server/cms-store";

const seoPath = (page: SeoPage) => (page === "home" ? "" : "/privacy");

export async function seoAlternates(page: SeoPage) {
  const path = seoPath(page);
  const [en, bn] = await Promise.all([getPublicCms("en"), getPublicCms("bn")]);
  return {
    en: en.seo[page]?.settings.canonical || localeUrl("en", path),
    bn: bn.seo[page]?.settings.canonical || localeUrl("bn", path),
  };
}

export async function pageMetadata(
  locale: Locale,
  page: SeoPage,
): Promise<Metadata> {
  const [data, languages] = await Promise.all([
    getPublicCms(locale),
    seoAlternates(page),
  ]);
  const cms = data.seo[page];
  const settings = cms?.settings;
  const copy = applyContent(locale, data.text);
  const title =
    settings?.title || (page === "home" ? copy.meta.title : copy.privacy.title);
  const description =
    settings?.description ||
    (page === "home" ? copy.meta.description : copy.privacy.collection);
  const canonical = languages[locale];
  const image = cms?.image
    ? {
        url: mediaUrl(cms.image.id),
        width: cms.image.width,
        height: cms.image.height,
        alt: cms.image.alt || title,
      }
    : { url: "/images/share.jpg", width: 1200, height: 630, alt: title };
  const card =
    settings?.twitterCard === "summary" ? "summary" : "summary_large_image";
  const type = locale === "bn" ? "bn_BD" : "en_BD";

  return {
    metadataBase: site.url,
    manifest: "/manifest.webmanifest",
    title,
    description,
    keywords: settings?.keywords
      ?.split(",")
      .map((key) => key.trim())
      .filter(Boolean),
    authors: settings?.author ? [{ name: settings.author }] : undefined,
    robots: settings?.robots,
    verification: settings?.googleVerification
      ? { google: settings.googleVerification }
      : undefined,
    alternates: {
      canonical,
      languages: {
        ...languages,
        "x-default": languages.en,
      },
    },
    openGraph: {
      type: "website",
      title: settings?.ogTitle || title,
      description: settings?.ogDescription || description,
      url: settings?.ogUrl || canonical,
      siteName: settings?.ogSiteName || site.name,
      locale: type,
      alternateLocale: [locale === "bn" ? "en_BD" : "bn_BD"],
      images: [image],
    },
    twitter: {
      card,
      title: settings?.twitterTitle || title,
      description: settings?.twitterDescription || description,
      site: settings?.twitterSite,
      creator: settings?.twitterCreator,
      images: [image],
    },
    icons: {
      apple: "/apple-touch-icon.png",
      icon: data.images.favicon
        ? mediaUrl(data.images.favicon.id)
        : "/icon.svg",
    },
    other: {
      "page-type": "product",
      "site-kind": "other",
      ...settings?.additional,
    },
  };
}
