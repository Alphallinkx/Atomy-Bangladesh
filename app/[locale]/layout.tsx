import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { site, localeUrl } from "@/config/site";
import { routing } from "@/i18n/routing";
import "../globals.css";

const jakarta = localFont({
  src: "../fonts/plus-jakarta-sans.woff2",
  variable: "--font-jakarta",
  weight: "400 800",
  display: "swap",
});
const bangla = localFont({
  src: [
    { path: "../fonts/hind-siliguri-400.woff2", weight: "400" },
    { path: "../fonts/hind-siliguri-700.woff2", weight: "700" },
  ],
  variable: "--font-bangla",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = { themeColor: "#f1f8ff" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = t("title");
  const description = t("description");
  const image = {
    url: "/images/share.jpg",
    width: 1200,
    height: 630,
    alt: title,
  };
  return {
    metadataBase: site.url,
    title,
    description,
    alternates: {
      canonical: localeUrl(locale),
      languages: {
        en: localeUrl("en"),
        bn: localeUrl("bn"),
        "x-default": localeUrl("en"),
      },
    },
    openGraph: {
      title,
      description,
      url: localeUrl(locale),
      images: [image],
      locale: locale === "bn" ? "bn_BD" : "en_BD",
      alternateLocale: [locale === "bn" ? "en_BD" : "bn_BD"],
      siteName: site.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    icons: { icon: "/icon.svg" },
    other: { "page-type": "product", "site-kind": "other" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html
      lang={locale}
      data-type="product"
      data-motion="quiet"
      suppressHydrationWarning
      className={`${jakarta.variable} ${bangla.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
